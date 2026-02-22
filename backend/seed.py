import sys
from database import SessionLocal, engine, DATABASE_URL
import models
from auth import hash_password

print("=" * 60)
print("SMARTQUEUE DATABASE SEEDER")
print("=" * 60)
print()

# Show which database we are connecting to (hide password)
safe_url = DATABASE_URL
if "@" in safe_url:
    parts = safe_url.split("@")
    safe_url = "***hidden***@" + parts[1]
print(f"Connecting to: {safe_url}")
print()

# Create all tables
try:
    models.Base.metadata.create_all(bind=engine)
    print("Tables created successfully")
except Exception as e:
    print(f"ERROR creating tables: {e}")
    sys.exit(1)

db = SessionLocal()

# Test connection
try:
    db.execute("SELECT 1")
    print("Database connection OK")
except Exception as e:
    print(f"ERROR connecting to database: {e}")
    sys.exit(1)

print()

# ========= ADMIN USERS =========
print("Seeding admin users...")
try:
    existing_admins = db.query(models.AdminUser).count()
    print(f"  Existing admin users: {existing_admins}")

    db.query(models.AdminUser).delete()
    db.commit()

    admins = [
        {
            "username": "admin",
            "password_hash": hash_password("DYPatil@2024"),
            "full_name": "Super Administrator",
            "role": "superadmin",
            "department": "all"
        },
        {
            "username": "office",
            "password_hash": hash_password("Office@123"),
            "full_name": "Office Staff",
            "role": "staff",
            "department": "certificate"
        },
        {
            "username": "admission",
            "password_hash": hash_password("Admit@123"),
            "full_name": "Admission Coordinator",
            "role": "staff",
            "department": "admission"
        }
    ]

    for a in admins:
        db.add(models.AdminUser(**a))

    db.commit()
    print(f"  Created {len(admins)} admin users")
except Exception as e:
    print(f"  ERROR seeding admins: {e}")
    db.rollback()

print()

# ========= STUDENTS =========
print("Seeding students...")
try:
    existing_students = db.query(models.Student).count()
    print(f"  Existing students: {existing_students}")

    db.query(models.Student).delete()
    db.commit()

    students = [
        {
            "enrollment_no": "DY2021001",
            "name": "Rahul Sharma",
            "branch": "Computer Engineering",
            "year": "3rd",
            "phone": "+919876543210",
            "email": "rahul@dypatil.edu"
        },
        {
            "enrollment_no": "DY2021002",
            "name": "Priya Patil",
            "branch": "Information Technology",
            "year": "3rd",
            "phone": "+919876543211",
            "email": "priya@dypatil.edu"
        },
        {
            "enrollment_no": "DY2021003",
            "name": "Amit Desai",
            "branch": "Electronics & Telecom",
            "year": "3rd",
            "phone": "+919876543212",
            "email": "amit@dypatil.edu"
        },
        {
            "enrollment_no": "DY2021004",
            "name": "Sneha Kulkarni",
            "branch": "Civil Engineering",
            "year": "3rd",
            "phone": "+919876543213",
            "email": "sneha@dypatil.edu"
        },
        {
            "enrollment_no": "DY2021005",
            "name": "Rohan More",
            "branch": "Mechanical Engineering",
            "year": "3rd",
            "phone": "+919876543214",
            "email": "rohan@dypatil.edu"
        },
        {
            "enrollment_no": "DY2022001",
            "name": "Kavita Joshi",
            "branch": "Computer Engineering",
            "year": "2nd",
            "phone": "+919876543215",
            "email": "kavita@dypatil.edu"
        },
        {
            "enrollment_no": "DY2022002",
            "name": "Vishal Naik",
            "branch": "Information Technology",
            "year": "2nd",
            "phone": "+919876543216",
            "email": "vishal@dypatil.edu"
        },
        {
            "enrollment_no": "DY2020001",
            "name": "Anjali Kale",
            "branch": "Electronics & Telecom",
            "year": "4th",
            "phone": "+919876543217",
            "email": "anjali@dypatil.edu"
        },
        {
            "enrollment_no": "DY2020002",
            "name": "Sagar Pawar",
            "branch": "Mechanical Engineering",
            "year": "4th",
            "phone": "+919876543218",
            "email": "sagar@dypatil.edu"
        },
        {
            "enrollment_no": "DY2023001",
            "name": "Meera Singh",
            "branch": "Civil Engineering",
            "year": "1st",
            "phone": "+919876543219",
            "email": "meera@dypatil.edu"
        }
    ]

    for s in students:
        student = models.Student(**s)
        db.add(student)

    db.commit()
    print(f"  Created {len(students)} students")

    # VERIFY they were actually saved
    count = db.query(models.Student).count()
    print(f"  Verification: {count} students now in database")

    # Print first student to confirm
    first = db.query(models.Student).first()
    if first:
        print(f"  First student: {first.enrollment_no} = {first.name}")
    else:
        print("  WARNING: No students found after insert!")

except Exception as e:
    print(f"  ERROR seeding students: {e}")
    db.rollback()

print()

# ========= ANNOUNCEMENTS =========
print("Seeding announcements...")
try:
    db.query(models.Announcement).delete()
    db.commit()

    announcements = [
        {
            "title": "Semester Exam Forms Available",
            "message": "Last date to fill exam forms is Dec 15, 2024. "
                       "Visit Examination Cell, B-Wing Room 201.",
            "priority": "high"
        },
        {
            "title": "Convocation Certificates Ready",
            "message": "2020-2023 batch certificates are ready. "
                       "Collect from Certificate Section with ID proof.",
            "priority": "normal"
        }
    ]

    for ann in announcements:
        db.add(models.Announcement(**ann))

    db.commit()
    print(f"  Created {len(announcements)} announcements")
except Exception as e:
    print(f"  ERROR seeding announcements: {e}")
    db.rollback()

db.close()

print()
print("=" * 60)
print("SEEDING COMPLETE")
print("=" * 60)
print()
print("Admin Logins:")
print("  username: admin     password: DYPatil@2024")
print("  username: office    password: Office@123")
print("  username: admission password: Admit@123")
print()
print("Test Students: DY2021001 through DY2023001")
print("=" * 60)