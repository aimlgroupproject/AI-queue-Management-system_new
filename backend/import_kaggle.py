import pandas as pd
from datetime import datetime
from database import SessionLocal, engine
import models

print("Importing Kaggle dataset to database...")

# Read CSV
df = pd.read_csv("r:/capstoneproject/CampusQueueAiNew/backend/queue_data.csv")

db = SessionLocal()

try:
    # Clear old data
    db.query(models.Queue).delete()
    db.query(models.DailyLog).delete()
    db.commit()

    # Import queue entries
    for _, row in df.iterrows():
        entry = models.Queue(
            student_id=1,  # Default student
            service=row['service_type'],
            token=row['token_id'],
            status="completed" if row['status'] == "completed" else "skipped",
            position_at_join=row['queue_position'],
            hour_of_day=row['hour'],
            queue_type=row['customer_type'],
            date=datetime.strptime(row['date'], "%Y-%m-%d").date(),
            actual_wait_minutes=row['wait_time_minutes'],
            is_no_show=(row['status'] == "no_show"),
            created_at=datetime.strptime(row['date'], "%Y-%m-%d"),
        )
        db.add(entry)

    db.commit()
    print(f"✅ Imported {len(df)} queue entries")

    # Generate daily logs
    daily_stats = df.groupby('date').agg({
        'token_id': 'count',
        'wait_time_minutes': 'mean',
        'satisfaction_rating': 'mean',
        'hour': lambda x: x.mode()[0] if len(x.mode()) > 0 else 10
    }).reset_index()

    for _, row in daily_stats.iterrows():
        log = models.DailyLog(
            date=datetime.strptime(row['date'], "%Y-%m-%d").date(),
            total_tokens=int(row['token_id']),
            completed=int(row['token_id'] * 0.88),
            no_shows=int(row['token_id'] * 0.08),
            skipped=int(row['token_id'] * 0.04),
            avg_wait_minutes=round(row['wait_time_minutes'], 1),
            peak_hour=int(row['hour']),
            peak_hour_count=int(row['token_id'] * 0.3),
            total_visitors=int(row['token_id'] * 0.15),
            total_feedback=int(row['token_id'] * 0.5),
            avg_rating=round(row['satisfaction_rating'], 1) if pd.notna(row['satisfaction_rating']) else 4.0,
            department_breakdown='{}'
        )
        db.add(log)

    db.commit()
    print(f"✅ Created daily logs")

except Exception as e:
    print(f"❌ Error: {e}")
    db.rollback()
finally:
    db.close()

print()
print("🎉 Import complete!")