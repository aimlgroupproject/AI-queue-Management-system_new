import json
from datetime import datetime, date
from sqlalchemy import func
from database import SessionLocal
import models


def generate_daily_report():
    """
    This runs automatically at 5PM every day.
    It creates a summary of the entire days queue activity
    and saves it to the daily_logs table.
    Admin can also trigger this manually.
    """
    db = SessionLocal()
    today = date.today()

    try:
        # Delete existing report for today if re-running
        existing = db.query(models.DailyLog).filter_by(date=today).first()
        if existing:
            db.delete(existing)
            db.commit()

        # Get all queue entries for today
        today_entries = db.query(models.Queue).filter(
            models.Queue.date == today
        ).all()

        total = len(today_entries)
        completed = len([e for e in today_entries if e.status == "completed"])
        no_shows = len([e for e in today_entries if e.is_no_show])
        skipped = len([e for e in today_entries if e.status == "skipped"])

        # Calculate average wait time
        wait_times = [
            e.actual_wait_minutes for e in today_entries
            if e.actual_wait_minutes > 0
        ]
        avg_wait = 0
        if wait_times:
            avg_wait = round(sum(wait_times) / len(wait_times), 1)

        # Find peak hour
        hour_counts = {}
        for e in today_entries:
            h = e.hour_of_day
            hour_counts[h] = hour_counts.get(h, 0) + 1

        peak_hour = 0
        peak_count = 0
        if hour_counts:
            peak_hour = max(hour_counts, key=hour_counts.get)
            peak_count = hour_counts[peak_hour]

        # Count visitors
        visitors_today = db.query(models.Visitor).filter(
            models.Visitor.created_at >= datetime.combine(
                today, datetime.min.time()
            )
        ).count()

        # Get feedback stats
        today_feedback = db.query(models.Feedback).filter(
            models.Feedback.created_at >= datetime.combine(
                today, datetime.min.time()
            )
        ).all()

        avg_rating = 0
        if today_feedback:
            avg_rating = round(
                sum(f.rating for f in today_feedback) / len(today_feedback),
                1
            )

        # Service breakdown
        dept_breakdown = {}
        for e in today_entries:
            svc = e.service
            if svc not in dept_breakdown:
                dept_breakdown[svc] = {
                    "total": 0,
                    "completed": 0,
                    "no_show": 0
                }
            dept_breakdown[svc]["total"] += 1
            if e.status == "completed":
                dept_breakdown[svc]["completed"] += 1
            if e.is_no_show:
                dept_breakdown[svc]["no_show"] += 1

        # Save the report
        log = models.DailyLog(
            date=today,
            total_tokens=total,
            completed=completed,
            no_shows=no_shows,
            skipped=skipped,
            avg_wait_minutes=avg_wait,
            peak_hour=peak_hour,
            peak_hour_count=peak_count,
            total_visitors=visitors_today,
            total_feedback=len(today_feedback),
            avg_rating=avg_rating,
            department_breakdown=json.dumps(dept_breakdown)
        )

        db.add(log)
        db.commit()
        print(
            f"[REPORT] Daily report for {today}: "
            f"{total} tokens, {completed} completed, "
            f"{no_shows} no-shows"
        )

    except Exception as e:
        print(f"[REPORT ERROR] {e}")
        db.rollback()
    finally:
        db.close()