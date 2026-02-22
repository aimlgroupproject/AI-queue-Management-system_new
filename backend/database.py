import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError("DATABASE_URL not set in .env file!")

# THIS IS THE FIX - Supabase requires SSL
if "sslmode" not in DATABASE_URL:
    if "?" in DATABASE_URL:
        DATABASE_URL += "&sslmode=require"
    else:
        DATABASE_URL += "?sslmode=require"

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,       # Tests connection before using it
    pool_recycle=300,          # Recycles stale connections every 5 min
    pool_size=5,               # Max 5 connections open
    max_overflow=10,           # 10 extra connections if needed
    connect_args={
        "connect_timeout": 10  # 10 second timeout
    }
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """
    This is a dependency function.
    It opens a database session, gives it to the route,
    and automatically closes it when the route finishes.
    This prevents connection leaks that caused your V1 DB issues.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()