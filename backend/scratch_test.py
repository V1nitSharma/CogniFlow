from backend.data_layer.database.connection import SessionLocal
from sqlalchemy import text
import json

db = SessionLocal()
try:
    q1 = db.execute(text("""
        SELECT agent_name, input_summary, output_summary, correction_note, timestamp 
        FROM agent_memory WHERE was_correct = false 
        ORDER BY timestamp DESC LIMIT 10;
    """)).fetchall()
    
    q2 = db.execute(text("""
        SELECT agent_name, COUNT(*) as runs, AVG(confidence_score) as avg_confidence 
        FROM agent_memory GROUP BY agent_name;
    """)).fetchall()
    
    q3 = db.execute(text("""
        SELECT from_agent, to_agent, message_type, payload, created_at 
        FROM agent_messages ORDER BY created_at DESC LIMIT 20;
    """)).fetchall()

    print("--- Q1: ---")
    for row in q1:
        print(dict(row._mapping))
    print("--- Q2: ---")
    for row in q2:
        print(dict(row._mapping))
    print("--- Q3: ---")
    for row in q3:
        print(dict(row._mapping))
except Exception as e:
    print("Error executing queries:", e)
finally:
    db.close()
