import os
import json
import models
import notifications
from datetime import datetime, date, timedelta
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from database import SessionLocal, engine, get_db
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
from typing import Optional
from ai_predictor import (
    predict_wait_time, get_service_list,
    get_department_for_service, get_all_departments,
    get_peak_hours_data, get_best_time_suggestion
)
from auth import (
    hash_password, verify_password,
    create_token, verify_token
)
from scheduler import generate_daily_report
from apscheduler.schedulers.background import BackgroundScheduler
from dotenv import load_dotenv

load_dotenv()

# Create all database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SmartQueue DY Patil API v2",
    description="AI-Powered Campus Queue Management System",
    version="2.0.0"
)

# Allow frontend to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Schedule daily report at 5PM
scheduler = BackgroundScheduler()
report_hour = int(os.getenv("REPORT_HOUR", "17"))
report_minute = int(os.getenv("REPORT_MINUTE", "0"))
scheduler.add_job(
    generate_daily_report,
    'cron',
    hour=report_hour,
    minute=report_minute
)
scheduler.start()


# =========================================
# HEALTH CHECK
# =========================================

@app.get("/")
def home():
    return {
        "status": "ok",
        "message": "SmartQueue DY Patil API v2",
        "version": "2.0.0"
    }

@app.get("/debug/students")
def debug_students(db: Session = Depends(get_db)):
    """
    Temporary debug route.
    Shows all students in the database.
    DELETE THIS BEFORE DEPLOYING TO PRODUCTION.
    """
    try:
        students = db.query(models.Student).all()
        return {
            "total_students": len(students),
            "students": [
                {
                    "id": s.id,
                    "enrollment_no": s.enrollment_no,
                    "name": s.name,
                    "branch": s.branch
                }
                for s in students
            ]
        }
    except Exception as e:
        return {
            "error": str(e),
            "error_type": type(e).__name__
        }
# =========================================
# ADMIN AUTHENTICATION
# =========================================

class AdminLoginRequest(BaseModel):
    username: str
    password: str


@app.post("/admin/login/")
def admin_login(req: AdminLoginRequest, db: Session = Depends(get_db)):
    """
    Admin login endpoint.
    Returns a JWT token that must be included in all admin requests.
    """
    admin = db.query(models.AdminUser).filter_by(
        username=req.username.strip().lower()
    ).first()

    if not admin:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not verify_password(req.password, admin.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not admin.is_active:
        raise HTTPException(status_code=403, detail="Account disabled")

    # Update last login time
    admin.last_login = datetime.utcnow()
    db.commit()

    # Create JWT token
    token = create_token({
        "sub": admin.username,
        "role": admin.role,
        "name": admin.full_name,
        "dept": admin.department
    })

    return {
        "token": token,
        "username": admin.username,
        "full_name": admin.full_name,
        "role": admin.role,
        "department": admin.department
    }


@app.get("/admin/verify/")
def verify_admin(auth=Depends(verify_token)):
    """Check if the current token is still valid"""
    return {
        "valid": True,
        "username": auth["username"],
        "role": auth["role"]
    }


# =========================================
# STUDENT ROUTES
# =========================================

@app.get("/student/{enrollment_no}")
def get_student(enrollment_no: str, db: Session = Depends(get_db)):
    """Verify enrollment number and return student info"""
    student = db.query(models.Student).filter_by(
        enrollment_no=enrollment_no.upper().strip()
    ).first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found. Check enrollment number."
        )

    return {
        "id": student.id,
        "name": student.name,
        "branch": student.branch,
        "year": student.year,
        "enrollment_no": student.enrollment_no,
        "phone": student.phone,
        "email": student.email
    }


@app.get("/services/")
def get_services():
    """Return available office services"""
    return {"services": get_service_list()}


@app.get("/departments/")
def get_departments():
    """Return all departments with locations"""
    return {"departments": get_all_departments()}


@app.get("/department/for-service/{service}")
def get_dept_for_service(service: str):
    """Find which department handles a specific service"""
    return get_department_for_service(service)


@app.get("/announcements/")
def get_announcements(db: Session = Depends(get_db)):
    """Get active announcements for student login page"""
    anns = db.query(models.Announcement).filter_by(
        is_active=True
    ).order_by(
        models.Announcement.created_at.desc()
    ).limit(10).all()

    return [{
        "id": a.id,
        "title": a.title,
        "message": a.message,
        "priority": a.priority,
        "created_at": str(a.created_at)
    } for a in anns]


# =========================================
# VISITOR ROUTES (New admission seekers)
# =========================================

class VisitorJoinRequest(BaseModel):
    name: str
    phone: str
    email: str = ""
    purpose: str
    city: str = ""
    interested_branch: str = ""


@app.post("/visitor/join/")
def visitor_join_queue(req: VisitorJoinRequest,
                       db: Session = Depends(get_db)):
    """
    For people who dont have enrollment number.
    They fill a form and get a queue token.
    """
    # Save visitor info
    visitor = models.Visitor(
        name=req.name.strip(),
        phone=req.phone.strip(),
        email=req.email.strip(),
        purpose=req.purpose,
        city=req.city.strip(),
        interested_branch=req.interested_branch
    )
    db.add(visitor)
    db.commit()
    db.refresh(visitor)

    # Calculate position and token
    waiting_count = db.query(models.Queue).filter_by(
        status="waiting"
    ).count()
    total_count = db.query(models.Queue).count()
    position = waiting_count + 1
    token = total_count + 1
    eta = predict_wait_time(position, req.purpose)
    dept_info = get_department_for_service(req.purpose)

    # Create queue entry
    entry = models.Queue(
        visitor_id=visitor.id,
        service=req.purpose,
        token=token,
        status="waiting",
        position_at_join=position,
        hour_of_day=datetime.now().hour,
        queue_type="visitor",
        date=date.today()
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)

    # Send SMS notification
    notifications.notify_token_issued(
        req.name, req.phone, token, req.purpose, eta, dept_info
    )

    return {
        "token": token,
        "position": position,
        "eta_minutes": eta,
        "service": req.purpose,
        "visitor_name": req.name,
        "queue_id": entry.id,
        "queue_type": "visitor",
        "department": dept_info
    }


# =========================================
# QUEUE ROUTES
# =========================================
@app.get("/queue/live/")
def get_live_queue():
    db = SessionLocal()
    try:
        waiting = db.query(models.Queue).filter_by(
            status="waiting"
        ).order_by(models.Queue.token).all()

        result = []
        for i, q in enumerate(waiting):
            result.append({
                "position": i + 1,
                "token": q.token,
                "service": q.service,
                "eta_minutes": predict_wait_time(i + 1, q.service)
            })

        completed_today = db.query(models.Queue).filter_by(
            status="completed"
        ).count()

        now_serving = None
        last_done = db.query(models.Queue).filter_by(
            status="completed"
        ).order_by(models.Queue.completed_at.desc()).first()
        if last_done:
            now_serving = last_done.token

        return {
            "queue": result,
            "total_waiting": len(result),
            "completed_today": completed_today,
            "now_serving": now_serving
        }
    finally:
        db.close()

@app.post("/join-queue/")
def join_queue(enrollment_no: str, service: str,
               db: Session = Depends(get_db)):
    """Student joins the queue"""
    student = db.query(models.Student).filter_by(
        enrollment_no=enrollment_no.upper().strip()
    ).first()

    if not student:
        return {"error": "Student not found. Check enrollment number."}

    # Check if already in queue
    already = db.query(models.Queue).filter_by(
        student_id=student.id,
        status="waiting"
    ).first()

    if already:
        return {
            "error": "You are already in the queue!",
            "token": already.token,
            "position": already.position_at_join
        }

    # Calculate position and token
    waiting_count = db.query(models.Queue).filter_by(
        status="waiting"
    ).count()
    total_count = db.query(models.Queue).count()
    position = waiting_count + 1
    token = total_count + 1
    eta = predict_wait_time(position, service)
    dept_info = get_department_for_service(service)

    # Save to database
    entry = models.Queue(
        student_id=student.id,
        service=service,
        token=token,
        status="waiting",
        position_at_join=position,
        hour_of_day=datetime.now().hour,
        queue_type="student",
        date=date.today()
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)

    # Send SMS
    # Send SMS
    print(f"[DEBUG] Calling notify — name:{student.name} phone:{student.phone} token:{token}")
    notifications.notify_token_issued(
        student.name, student.phone, token, service, eta, dept_info
    )
    print(f"[DEBUG] notify call finished")
    notifications.notify_token_issued(
        student.name, student.phone, token, service, eta, dept_info
    )

    return {
        "token": token,
        "position": position,
        "eta_minutes": eta,
        "service": service,
        "student_name": student.name,
        "queue_id": entry.id,
        "queue_type": "student",
        "department": dept_info
    }


@app.get("/queue/")
def get_queue(db: Session = Depends(get_db)):
    """Get full queue with student/visitor names"""
    entries = db.query(models.Queue).order_by(models.Queue.token).all()
    result = []

    for q in entries:
        name = "Unknown"
        enrollment = ""
        branch = ""
        phone = ""

        if q.queue_type == "visitor" and q.visitor_id:
            visitor = db.query(models.Visitor).filter_by(
                id=q.visitor_id
            ).first()
            if visitor:
                name = visitor.name + " (Visitor)"
                phone = visitor.phone
        elif q.student_id:
            student = db.query(models.Student).filter_by(
                id=q.student_id
            ).first()
            if student:
                name = student.name
                enrollment = student.enrollment_no
                branch = student.branch
                phone = student.phone

        dept_info = get_department_for_service(q.service)

        result.append({
            "id": q.id,
            "token": q.token,
            "service": q.service,
            "status": q.status,
            "student_name": name,
            "enrollment_no": enrollment,
            "branch": branch,
            "phone": phone,
            "queue_type": q.queue_type,
            "is_no_show": q.is_no_show,
            "created_at": str(q.created_at),
            "called_at": str(q.called_at) if q.called_at else None,
            "completed_at": str(q.completed_at) if q.completed_at else None,
            "actual_wait": q.actual_wait_minutes,
            "eta_minutes": predict_wait_time(
                q.position_at_join, q.service
            ),
            "department": dept_info
        })

    return result


@app.get("/queue/status/{token}")
def get_token_status(token: int, db: Session = Depends(get_db)):
    """Student checks their token status"""
    entry = db.query(models.Queue).filter_by(token=token).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Token not found")

    waiting_ahead = db.query(models.Queue).filter(
        models.Queue.status == "waiting",
        models.Queue.token < token
    ).count()

    dept_info = get_department_for_service(entry.service)

    return {
        "token": entry.token,
        "status": entry.status,
        "service": entry.service,
        "waiting_ahead": waiting_ahead,
        "eta_minutes": predict_wait_time(waiting_ahead + 1, entry.service),
        "is_no_show": entry.is_no_show,
        "department": dept_info,
        "created_at": str(entry.created_at)
    }


@app.post("/call-next/")
def call_next(auth=Depends(verify_token),
              db: Session = Depends(get_db)):
    """Admin calls next student in queue"""
    nxt = db.query(models.Queue).filter_by(
        status="waiting"
    ).order_by(models.Queue.token).first()

    if not nxt:
        return {"message": "Queue is empty"}

    # Mark as completed
    nxt.status = "completed"
    nxt.called_at = datetime.utcnow()
    nxt.completed_at = datetime.utcnow()

    if nxt.created_at:
        diff = (datetime.utcnow() - nxt.created_at).total_seconds() / 60
        nxt.actual_wait_minutes = round(diff, 1)

    db.commit()

    # Alert the person who is now next in line
    second = db.query(models.Queue).filter_by(
        status="waiting"
    ).order_by(models.Queue.token).first()

    if second:
        if second.queue_type == "visitor" and second.visitor_id:
            v = db.query(models.Visitor).filter_by(
                id=second.visitor_id
            ).first()
            if v:
                notifications.notify_almost_turn(
                    v.name, v.phone, second.token
                )
        elif second.student_id:
            s = db.query(models.Student).filter_by(
                id=second.student_id
            ).first()
            if s:
                notifications.notify_almost_turn(
                    s.name, s.phone, second.token
                )

    # Send feedback request to completed person
    if nxt.queue_type == "visitor" and nxt.visitor_id:
        v = db.query(models.Visitor).filter_by(id=nxt.visitor_id).first()
        if v:
            notifications.notify_feedback_request(
                v.name, v.phone, nxt.token
            )
    elif nxt.student_id:
        s = db.query(models.Student).filter_by(id=nxt.student_id).first()
        if s:
            notifications.notify_feedback_request(
                s.name, s.phone, nxt.token
            )

    return {
        "message": f"Token {nxt.token} completed",
        "completed_token": nxt.token,
        "actual_wait": nxt.actual_wait_minutes
    }


@app.post("/mark-no-show/{queue_id}")
def mark_no_show(queue_id: int,
                 auth=Depends(verify_token),
                 db: Session = Depends(get_db)):
    """Admin marks a student as no-show (called but didnt come)"""
    entry = db.query(models.Queue).filter_by(id=queue_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")

    entry.is_no_show = True
    entry.status = "skipped"
    db.commit()

    return {
        "message": f"Token {entry.token} marked as NO SHOW"
    }


@app.post("/skip-token/{queue_id}")
def skip_token(queue_id: int,
               auth=Depends(verify_token),
               db: Session = Depends(get_db)):
    """Admin skips a student"""
    entry = db.query(models.Queue).filter_by(id=queue_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    entry.status = "skipped"
    db.commit()
    return {"message": f"Token {entry.token} skipped"}


@app.delete("/clear-queue/")
def clear_queue(auth=Depends(verify_token),
                db: Session = Depends(get_db)):
    """Admin clears queue. Generates report first."""
    generate_daily_report()
    db.query(models.Queue).delete()
    db.commit()
    return {"message": "Queue cleared. Daily report saved."}


# =========================================
# ANALYTICS
# =========================================

@app.get("/analytics/peak-hours/")
def peak_hours(days: int = 7, db: Session = Depends(get_db)):
    return {"peak_hours": get_peak_hours_data(db, days)}


@app.get("/analytics/best-time/")
def best_time(db: Session = Depends(get_db)):
    return get_best_time_suggestion(db)


@app.get("/analytics/service-breakdown/")
def service_breakdown(db: Session = Depends(get_db)):
    """Get breakdown of services for today"""
    today_entries = db.query(models.Queue).filter(
        models.Queue.date == date.today()
    ).all()

    breakdown = {}
    for e in today_entries:
        if e.service not in breakdown:
            breakdown[e.service] = {
                "total": 0,
                "waiting": 0,
                "completed": 0,
                "no_show": 0
            }
        breakdown[e.service]["total"] += 1
        if e.status == "waiting":
            breakdown[e.service]["waiting"] += 1
        elif e.status == "completed":
            breakdown[e.service]["completed"] += 1
        if e.is_no_show:
            breakdown[e.service]["no_show"] += 1

    return breakdown


# =========================================
# FEEDBACK
# =========================================

class FeedbackIn(BaseModel):
    token_id: int
    rating: int
    comment: str = ""
    suggestion: str = ""
    department: str = ""


@app.post("/feedback/")
def submit_feedback(req: FeedbackIn, db: Session = Depends(get_db)):
    if not 1 <= req.rating <= 5:
        raise HTTPException(status_code=400, detail="Rating must be 1-5")

    fb = models.Feedback(
        token_id=req.token_id,
        rating=req.rating,
        comment=req.comment,
        suggestion=req.suggestion,
        department=req.department
    )
    db.add(fb)
    db.commit()
    return {"message": "Thank you for your feedback!"}


@app.get("/admin/feedback/")
def get_all_feedback(auth=Depends(verify_token),
                     db: Session = Depends(get_db)):
    all_fb = db.query(models.Feedback).order_by(
        models.Feedback.created_at.desc()
    ).all()

    return [{
        "id": f.id,
        "token_id": f.token_id,
        "rating": f.rating,
        "comment": f.comment,
        "suggestion": f.suggestion,
        "department": f.department,
        "created_at": str(f.created_at)
    } for f in all_fb]


# =========================================
# ADMIN STATS AND DAILY LOGS
# =========================================

@app.get("/admin/stats/")
def get_stats(auth=Depends(verify_token),
              db: Session = Depends(get_db)):
    """Get todays statistics"""
    today_entries = db.query(models.Queue).filter(
        models.Queue.date == date.today()
    ).all()

    total = len(today_entries)
    waiting = len([e for e in today_entries if e.status == "waiting"])
    completed = len([e for e in today_entries if e.status == "completed"])
    skipped = len([e for e in today_entries if e.status == "skipped"])
    no_shows = len([e for e in today_entries if e.is_no_show])

    wait_times = [
        e.actual_wait_minutes for e in today_entries
        if e.actual_wait_minutes > 0
    ]
    avg_wait = 0
    if wait_times:
        avg_wait = round(sum(wait_times) / len(wait_times), 1)

    feedbacks = db.query(models.Feedback).filter(
        models.Feedback.created_at >= datetime.combine(
            date.today(), datetime.min.time()
        )
    ).all()

    avg_rating = 0
    if feedbacks:
        avg_rating = round(
            sum(f.rating for f in feedbacks) / len(feedbacks), 1
        )

    visitors_today = db.query(models.Visitor).filter(
        models.Visitor.created_at >= datetime.combine(
            date.today(), datetime.min.time()
        )
    ).count()

    return {
        "total": total,
        "waiting": waiting,
        "completed": completed,
        "skipped": skipped,
        "no_shows": no_shows,
        "avg_wait_minutes": avg_wait,
        "avg_rating": avg_rating,
        "total_feedback": len(feedbacks),
        "visitors_today": visitors_today,
        "date": str(date.today())
    }


@app.get("/admin/daily-logs/")
def get_daily_logs(days: int = 30,
                   auth=Depends(verify_token),
                   db: Session = Depends(get_db)):
    """Get last N days of daily reports"""
    cutoff = date.today() - timedelta(days=days)
    logs = db.query(models.DailyLog).filter(
        models.DailyLog.date >= cutoff
    ).order_by(models.DailyLog.date.desc()).all()

    return [{
        "id": l.id,
        "date": str(l.date),
        "total_tokens": l.total_tokens,
        "completed": l.completed,
        "no_shows": l.no_shows,
        "skipped": l.skipped,
        "avg_wait_minutes": l.avg_wait_minutes,
        "peak_hour": l.peak_hour,
        "peak_hour_count": l.peak_hour_count,
        "total_visitors": l.total_visitors,
        "total_feedback": l.total_feedback,
        "avg_rating": l.avg_rating,
        "department_breakdown": json.loads(l.department_breakdown)
    } for l in logs]


@app.post("/admin/generate-report/")
def force_report(auth=Depends(verify_token)):
    """Manually trigger daily report generation"""
    generate_daily_report()
    return {"message": "Daily report generated successfully"}


# =========================================
# ANNOUNCEMENTS (Admin)
# =========================================

class AnnouncementIn(BaseModel):
    title: str
    message: str
    priority: str = "normal"


@app.post("/admin/announcements/")
def create_announcement(req: AnnouncementIn,
                        auth=Depends(verify_token),
                        db: Session = Depends(get_db)):
    ann = models.Announcement(
        title=req.title,
        message=req.message,
        priority=req.priority
    )
    db.add(ann)
    db.commit()
    return {"message": "Announcement posted"}


@app.delete("/admin/announcements/{ann_id}")
def delete_announcement(ann_id: int,
                        auth=Depends(verify_token),
                        db: Session = Depends(get_db)):
    ann = db.query(models.Announcement).filter_by(id=ann_id).first()
    if ann:
        ann.is_active = False
        db.commit()
    return {"message": "Announcement removed"}