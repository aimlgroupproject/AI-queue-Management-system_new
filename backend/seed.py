import sys
from sqlalchemy import text
from database import SessionLocal, engine, DATABASE_URL
import models
from auth import hash_password

print("=" * 60)
print("SMARTQUEUE DATABASE SEEDER")
print("=" * 60)
print()

safe_url = DATABASE_URL
if "@" in safe_url:
    parts = safe_url.split("@")
    safe_url = "***hidden***@" + parts[1]
print(f"Connecting to: {safe_url}")
print()

try:
    models.Base.metadata.create_all(bind=engine)
    print("Tables created successfully")
except Exception as e:
    print(f"ERROR creating tables: {e}")
    sys.exit(1)

db = SessionLocal()

try:
    db.execute(text("SELECT 1"))
    print("Database connection OK")
except Exception as e:
    print(f"ERROR connecting to database: {e}")
    sys.exit(1)

print()

# ========= ADMIN USERS =========
print("Seeding admin users...")
try:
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
    db.query(models.Student).delete()
    db.commit()

    students = [
        {"enrollment_no": "23212350081", "name": "KHANDAVE BHUSHAN GANESH", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "bhushan@dypatil.edu"},
        {"enrollment_no": "23212350082", "name": "GAIKWAD UTKARSH SANJAY", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "utkarsh@dypatil.edu"},
        {"enrollment_no": "23212350083", "name": "PATIL BHAVESH SUNIL", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "bhavesh@dypatil.edu"},
        {"enrollment_no": "23212350084", "name": "TODKAR SARTHAK SANJAY", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "sarthak@dypatil.edu"},
        {"enrollment_no": "23212350085", "name": "NAKHATE PARTH PRAMOD", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "parth@dypatil.edu"},
        {"enrollment_no": "23212350086", "name": "RAJPUT PRANAV SHAILENDRA", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "pranav@dypatil.edu"},
        {"enrollment_no": "23212350087", "name": "DHANSHETTI ATHARVA PRAVIN", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "atharva@dypatil.edu"},
        {"enrollment_no": "23212350088", "name": "DOLAS ANSH KAILASH", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "ansh@dypatil.edu"},
        {"enrollment_no": "23212350089", "name": "PARASE SAURABH SANJAY", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "saurabh@dypatil.edu"},
        {"enrollment_no": "23212350090", "name": "ANDHARE ADITYA PARMESHWAR", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "aditya.a@dypatil.edu"},
        {"enrollment_no": "23212350091", "name": "MULANI SALMAN HAIMUDDIN", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "salman@dypatil.edu"},
        {"enrollment_no": "23212350092", "name": "CHAUDHARI HITESH SURENDRA", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "hitesh@dypatil.edu"},
        {"enrollment_no": "23212350093", "name": "SAWANE DHIRYASHIL VITTHAL", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "dhiryashil@dypatil.edu"},
        {"enrollment_no": "23212350094", "name": "SHIRKE SOHAM ANANTA", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "soham@dypatil.edu"},
        {"enrollment_no": "23212350095", "name": "VIREN NILESH RANAWARE", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "viren@dypatil.edu"},
        {"enrollment_no": "23212350096", "name": "THAMKE ADITYA ANAND", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "aditya.t@dypatil.edu"},
        {"enrollment_no": "23212350097", "name": "SURYAWANSHI PRANALI MAHENDRA", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "pranali@dypatil.edu"},
        {"enrollment_no": "23212350098", "name": "SUGAT BALRAJ KATKE", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "balraj@dypatil.edu"},
        {"enrollment_no": "23212350099", "name": "DESHMUKH YASHRAJ PANDIT", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "yashraj@dypatil.edu"},
        {"enrollment_no": "23212350100", "name": "REGE ATHARVA PRASAD", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "atharva.r@dypatil.edu"},
        {"enrollment_no": "23212350101", "name": "LAGAD VIKAS BABASAHEB", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "vikas@dypatil.edu"},
        {"enrollment_no": "23212350102", "name": "CHIKANE CHETAN DATTATRAY", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "chetan@dypatil.edu"},
        {"enrollment_no": "23212350103", "name": "VARAD PANCHAL", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "varad@dypatil.edu"},
        {"enrollment_no": "23212350104", "name": "RATNAPARKHE ANIKET SHIVAJIRAO", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "aniket@dypatil.edu"},
        {"enrollment_no": "23212350105", "name": "PANSARE JAY NITIN", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "jay@dypatil.edu"},
        {"enrollment_no": "23212350106", "name": "KOKATE RAJ SUDHIR", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "raj@dypatil.edu"},
        {"enrollment_no": "23212350107", "name": "DIGHE PRASAD ANKUSH", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "prasad@dypatil.edu"},
        {"enrollment_no": "23212350108", "name": "SHEDGE ATHARV SAMADHAN", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "atharv@dypatil.edu"},
        {"enrollment_no": "23212350109", "name": "ADITYA ANIL SHINDE", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "aditya.s@dypatil.edu"},
        {"enrollment_no": "23212350110", "name": "BATTEWAR ISHWAR AVINASH", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "ishwar@dypatil.edu"},
        {"enrollment_no": "23212350111", "name": "SALUNKHE VITTHAL NETAJI", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "vitthal@dypatil.edu"},
        {"enrollment_no": "23212350112", "name": "JADHAV TANVI RAHUL", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "+919834332515", "email": "tanvi@dypatil.edu"},
        {"enrollment_no": "23212350113", "name": "PATIL MOHIT BHAGWAN", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "mohit@dypatil.edu"},
        {"enrollment_no": "23212350114", "name": "BAHETI PIYUSH BALAPRASAD", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "piyush@dypatil.edu"},
        {"enrollment_no": "23212350115", "name": "MALI RITESH ANIL", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "ritesh@dypatil.edu"},
        {"enrollment_no": "23212350116", "name": "KHOSE ADITYA DATTA", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "aditya.k@dypatil.edu"},
        {"enrollment_no": "23212350117", "name": "KAMBLE AAKANSHA CHANDRAKANT", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "aakansha@dypatil.edu"},
        {"enrollment_no": "23212350118", "name": "DIVYESH DEEPRATNA NILANGEKAR", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "divyesh@dypatil.edu"},
        {"enrollment_no": "23212350119", "name": "PATIL GIRISH SHARAD", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "girish@dypatil.edu"},
        {"enrollment_no": "23212350120", "name": "ADAKURE KASTURI BHARAMA", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "kasturi@dypatil.edu"},
        {"enrollment_no": "23212350121", "name": "PISE PRAJVAL NAVANATH", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "+918850295275", "email": "prajval@dypatil.edu"},
        {"enrollment_no": "23212350122", "name": "BHAGAT PRATIK SOPAN", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "pratik@dypatil.edu"},
        {"enrollment_no": "23212350123", "name": "SHEVKAR SIDDHESH GANESH", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "siddhesh@dypatil.edu"},
        {"enrollment_no": "23212350124", "name": "MHATRE SUJAL MAHESH", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "sujal@dypatil.edu"},
        {"enrollment_no": "23212350125", "name": "WAGHMARE VEDANT VISHWANATH", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "vedant@dypatil.edu"},
        {"enrollment_no": "23212350126", "name": "THAKUR RIYA AJAY", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "+918767448009", "email": "riya@dypatil.edu"},
        {"enrollment_no": "23212350127", "name": "WAYASE KUNAL VITTHAL", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "kunal@dypatil.edu"},
        {"enrollment_no": "23212350128", "name": "KAKAD OMKAR ABAJI", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "omkar@dypatil.edu"},
        {"enrollment_no": "23212350129", "name": "SONTAKKE ARYAN ASHOK", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "aryan@dypatil.edu"},
        {"enrollment_no": "23212350130", "name": "ARYA MAHENDRA THORAT", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "+918767934040", "email": "mahendra@dypatil.edu"},
        {"enrollment_no": "23212350131", "name": "TALEKAR AMIT SUBHASH", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "amit@dypatil.edu"},
        {"enrollment_no": "23212350132", "name": "YASH SUHAS KSHIRSAGAR", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "yash@dypatil.edu"},
        {"enrollment_no": "23212350133", "name": "YADAV ADITYA DEEPAK", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "aditya.y@dypatil.edu"},
        {"enrollment_no": "23212350134", "name": "SHINDE YASH SANTOSH", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "yash.s@dypatil.edu"},
        {"enrollment_no": "23212350135", "name": "PAWAR DARSHAN DEEPAK", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "darshan@dypatil.edu"},
        {"enrollment_no": "23212350136", "name": "DHOKRAT SHUBHAM HEMANT", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "shubham@dypatil.edu"},
        {"enrollment_no": "23212350137", "name": "THORAT OM SHIVAJI", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "om@dypatil.edu"},
        {"enrollment_no": "23212350138", "name": "PRAJWAL SUNDAR DOIPHODE", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "prajwal@dypatil.edu"},
        {"enrollment_no": "23212350139", "name": "PRAVARTAK VIJAY SONTAKKE", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "vijay@dypatil.edu"},
        {"enrollment_no": "23212350140", "name": "CHAUDHARI SHUBHAM NILESH", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "shubham.c@dypatil.edu"},
        {"enrollment_no": "23212350141", "name": "KOLSE SWAPNIL LAXMAN", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "swapnil@dypatil.edu"},
        {"enrollment_no": "23212350142", "name": "TAUR ARYAN DILIP", "branch": "Artificial Intelligence & Machine Learning", "year": "2nd", "phone": "", "email": "aryan.t@dypatil.edu"},
    ]

    for index, s in enumerate(students, start=1):
        s["phone"] = f"+910000000{index:03d}"
        student = models.Student(**s)
        db.add(student)

    db.commit()
    print(f"  Created {len(students)} students")

    count = db.query(models.Student).count()
    print(f"  Verification: {count} students now in database")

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
            "message": "Last date to fill exam forms is Dec 15, 2026.",
            "priority": "high"
        },
        {
            "title": "Convocation Certificates Ready",
            "message": "2024-2025 batch certificates are ready.",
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
print("Test Students: 23212350081 through 23212350142 (62 students)")
print("=" * 60)