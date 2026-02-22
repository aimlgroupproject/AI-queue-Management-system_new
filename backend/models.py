from sqlalchemy import Column, Integer, String, Float, Text
from sqlalchemy import DateTime, ForeignKey, Boolean, Date
from database import Base
from datetime import datetime


class Student(Base):
    """Students with enrollment numbers from college database"""
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    enrollment_no = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    branch = Column(String, default="")
    year = Column(String, default="")
    phone = Column(String, default="")
    email = Column(String, default="")
    created_at = Column(DateTime, default=datetime.utcnow)


class Visitor(Base):
    """
    NEW - For people who want admission info
    but dont have enrollment number yet.
    They get a separate queue entry.
    """
    __tablename__ = "visitors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    email = Column(String, default="")
    purpose = Column(String, nullable=False)
    city = Column(String, default="")
    interested_branch = Column(String, default="")
    created_at = Column(DateTime, default=datetime.utcnow)


class Queue(Base):
    """
    One row per person who joins the queue.
    Can be a student OR a visitor.
    Added no-show tracking and timestamps.
    """
    __tablename__ = "queue"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=True)
    visitor_id = Column(Integer, ForeignKey("visitors.id"), nullable=True)
    service = Column(String, nullable=False)
    token = Column(Integer, nullable=False)
    status = Column(String, default="waiting")
    position_at_join = Column(Integer, default=0)
    hour_of_day = Column(Integer, default=0)
    actual_wait_minutes = Column(Float, default=0.0)
    called_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    is_no_show = Column(Boolean, default=False)
    queue_type = Column(String, default="student")
    created_at = Column(DateTime, default=datetime.utcnow)
    date = Column(Date, default=datetime.utcnow().date)


class Feedback(Base):
    """Student ratings and suggestions after service"""
    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True, index=True)
    token_id = Column(Integer, ForeignKey("queue.id"))
    rating = Column(Integer, nullable=False)
    comment = Column(Text, default="")
    suggestion = Column(Text, default="")
    department = Column(String, default="")
    created_at = Column(DateTime, default=datetime.utcnow)


class DailyLog(Base):
    """
    NEW - Auto-generated report at 5PM every day.
    Stores summary of the entire day.
    Admin can also manually trigger this.
    """
    __tablename__ = "daily_logs"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, unique=True, nullable=False)
    total_tokens = Column(Integer, default=0)
    completed = Column(Integer, default=0)
    no_shows = Column(Integer, default=0)
    skipped = Column(Integer, default=0)
    avg_wait_minutes = Column(Float, default=0.0)
    peak_hour = Column(Integer, default=0)
    peak_hour_count = Column(Integer, default=0)
    total_visitors = Column(Integer, default=0)
    total_feedback = Column(Integer, default=0)
    avg_rating = Column(Float, default=0.0)
    department_breakdown = Column(Text, default="{}")
    created_at = Column(DateTime, default=datetime.utcnow)


class AdminUser(Base):
    """
    NEW - Secure admin accounts.
    Passwords are hashed with bcrypt.
    Role can be superadmin or staff.
    """
    __tablename__ = "admin_users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, nullable=False)
    password_hash = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    role = Column(String, default="staff")
    department = Column(String, default="all")
    is_active = Column(Boolean, default=True)
    last_login = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Announcement(Base):
    """
    NEW - Admin can post announcements
    that show up on the student login page.
    """
    __tablename__ = "announcements"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    priority = Column(String, default="normal")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)