from datetime import datetime
from sqlalchemy.orm import Session
from sqlalchemy import func
import models


# Average service time per task in minutes
AVG_SERVICE_TIMES = {
    "Bonafide Certificate": 4,
    "ID Card Issue/Replacement": 3,
    "Transfer Certificate": 8,
    "NOC (No Objection Certificate)": 5,
    "Character Certificate": 6,
    "Migration Certificate": 10,
    "Fee Receipt / Refund": 3,
    "Exam Related Query": 6,
    "Admission Inquiry": 15,
    "Scholarship Query": 10,
    "Hostel Related": 8,
    "Library Card Issue": 3,
    "Other": 5,
}


# NEW - Department info with exact locations
# This tells students WHERE to go for each service
DEPARTMENTS = {
    "admission": {
        "name": "Admission Office",
        "services": [
            "Admission Inquiry",
            "Fee Receipt / Refund",
            "Scholarship Query"
        ],
        "icon": "graduation-cap",
        "emoji": "🎓",
        "location": "Ground Floor, A-Wing, Room 102",
        "floor": "Ground Floor",
        "building": "A-Wing",
        "contact": "020-12345601",
        "hours": "9:00 AM - 5:00 PM"
    },
    "examination": {
        "name": "Examination Cell",
        "services": [
            "Exam Related Query",
            "Migration Certificate"
        ],
        "icon": "clipboard",
        "emoji": "📝",
        "location": "First Floor, B-Wing, Room 201",
        "floor": "First Floor",
        "building": "B-Wing",
        "contact": "020-12345602",
        "hours": "9:00 AM - 4:30 PM"
    },
    "certificate": {
        "name": "Certificate Section",
        "services": [
            "Bonafide Certificate",
            "Transfer Certificate",
            "NOC (No Objection Certificate)",
            "Character Certificate"
        ],
        "icon": "scroll",
        "emoji": "📜",
        "location": "Ground Floor, A-Wing, Room 105",
        "floor": "Ground Floor",
        "building": "A-Wing",
        "contact": "020-12345603",
        "hours": "9:30 AM - 4:00 PM"
    },
    "accounts": {
        "name": "Accounts Office",
        "services": [
            "Fee Receipt / Refund",
            "Scholarship Query"
        ],
        "icon": "wallet",
        "emoji": "💰",
        "location": "Ground Floor, C-Wing, Room 108",
        "floor": "Ground Floor",
        "building": "C-Wing",
        "contact": "020-12345604",
        "hours": "10:00 AM - 3:00 PM"
    },
    "student_welfare": {
        "name": "Student Welfare",
        "services": [
            "Hostel Related",
            "ID Card Issue/Replacement",
            "Library Card Issue"
        ],
        "icon": "home",
        "emoji": "🏠",
        "location": "Second Floor, A-Wing, Room 301",
        "floor": "Second Floor",
        "building": "A-Wing",
        "contact": "020-12345605",
        "hours": "9:00 AM - 5:00 PM"
    },
    "general": {
        "name": "General Office",
        "services": ["Other"],
        "icon": "building",
        "emoji": "🏢",
        "location": "Ground Floor, Main Building, Room 101",
        "floor": "Ground Floor",
        "building": "Main Building",
        "contact": "020-12345600",
        "hours": "9:00 AM - 5:00 PM"
    }
}


def predict_wait_time(position, service):
    """
    Estimate wait time based on position and service type.
    Formula: position x average_service_time
    """
    avg = AVG_SERVICE_TIMES.get(service, 5)
    estimated = position * avg
    return max(estimated, 1)


def get_service_list():
    """Returns all available services for dropdown"""
    return list(AVG_SERVICE_TIMES.keys())


def get_department_for_service(service):
    """Find which department handles a given service"""
    for dept_code, dept in DEPARTMENTS.items():
        if service in dept["services"]:
            return {
                "code": dept_code,
                "name": dept["name"],
                "emoji": dept["emoji"],
                "location": dept["location"],
                "floor": dept["floor"],
                "building": dept["building"],
                "contact": dept["contact"],
                "hours": dept["hours"]
            }
    # Default fallback
    return {
        "code": "general",
        "name": "General Office",
        "emoji": "🏢",
        "location": "Ground Floor, Main Building",
        "floor": "Ground Floor",
        "building": "Main Building",
        "contact": "020-12345600",
        "hours": "9:00 AM - 5:00 PM"
    }


def get_all_departments():
    """Returns all departments with their services"""
    result = []
    for code, dept in DEPARTMENTS.items():
        result.append({
            "code": code,
            "name": dept["name"],
            "emoji": dept["emoji"],
            "location": dept["location"],
            "floor": dept["floor"],
            "building": dept["building"],
            "contact": dept["contact"],
            "hours": dept["hours"],
            "services": dept["services"]
        })
    return result


def get_peak_hours_data(db, days=7):
    """
    Analyze last N days of queue data to find peak hours.
    Returns hourly count from 9AM to 5PM.
    Used for the peak hours bar chart in admin and student views.
    """
    from datetime import timedelta
    cutoff = datetime.utcnow() - timedelta(days=days)

    results = db.query(
        models.Queue.hour_of_day,
        func.count(models.Queue.id).label("count")
    ).filter(
        models.Queue.created_at >= cutoff
    ).group_by(
        models.Queue.hour_of_day
    ).order_by(
        models.Queue.hour_of_day
    ).all()

    hours_data = []
    for hour in range(9, 18):  # 9 AM to 5 PM
        count = 0
        for r in results:
            if r.hour_of_day == hour:
                count = r.count
                break

        # Format hour label nicely
        if hour < 12:
            label = f"{hour} AM"
        elif hour == 12:
            label = "12 PM"
        else:
            label = f"{hour - 12} PM"

        # Determine crowd level
        if count < 5:
            level = "low"
        elif count < 15:
            level = "medium"
        else:
            level = "high"

        hours_data.append({
            "hour": hour,
            "label": label,
            "count": count,
            "level": level
        })

    return hours_data


def get_best_time_suggestion(db):
    """
    Analyzes historical data and tells students
    the best and worst times to visit the office.
    This is shown on the student login page.
    """
    peak_data = get_peak_hours_data(db)

    # If no historical data exists yet
    has_data = any(h["count"] > 0 for h in peak_data)
    if not has_data:
        return {
            "suggestion": "No historical data yet. Morning hours "
                         "(9-11 AM) are generally less crowded.",
            "best_hours": ["9 AM", "10 AM", "11 AM"],
            "avoid_hours": ["12 PM", "2 PM"],
            "current_load": "unknown"
        }

    # Sort by count to find best and worst times
    sorted_hours = sorted(peak_data, key=lambda x: x["count"])
    best = sorted_hours[:3]   # 3 least busy hours
    worst = sorted_hours[-3:]  # 3 most busy hours

    # Check current hour load
    current_hour = datetime.now().hour
    current_count = 0
    for h in peak_data:
        if h["hour"] == current_hour:
            current_count = h["count"]

    if current_count < 5:
        current_load = "low"
    elif current_count < 15:
        current_load = "medium"
    else:
        current_load = "high"

    return {
        "suggestion": (
            f"Best time to visit: {best[0]['label']} to "
            f"{best[-1]['label']}. "
            f"Avoid: {worst[-1]['label']} (busiest hour)."
        ),
        "best_hours": [h["label"] for h in best],
        "avoid_hours": [h["label"] for h in worst],
        "current_load": current_load,
        "peak_data": peak_data
    }