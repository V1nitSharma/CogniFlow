import base64
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.data_layer.database.connection import get_db
from backend.data_layer.database.models import User
from pydantic import BaseModel

router = APIRouter()

class GoogleLoginRequest(BaseModel):
    credential: str

def decode_google_token(token: str):
    try:
        # Google ID Token is a JWT: header.payload.signature
        parts = token.split('.')
        if len(parts) != 3:
            raise ValueError("Invalid token format")
            
        payload = parts[1]
        # Pad payload base64 string
        padded_payload = payload + '=' * (4 - len(payload) % 4)
        decoded_bytes = base64.urlsafe_b64decode(padded_payload)
        payload_data = json.loads(decoded_bytes.decode('utf-8'))
        
        return {
            "google_id": payload_data.get("sub"),
            "email": payload_data.get("email"),
            "name": payload_data.get("name"),
            "picture": payload_data.get("picture")
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to decode credential: {str(e)}")

@router.post("/google-login")
def google_login(req: GoogleLoginRequest, db: Session = Depends(get_db)):
    """
    Accepts a Google Sign-In JWT token from the client, decodes it,
    and upserts user information in PostgreSQL.
    """
    user_info = decode_google_token(req.credential)
    
    if not user_info["email"] or not user_info["google_id"]:
        raise HTTPException(status_code=400, detail="Incomplete Google account info received.")

    # Query if user already exists by email
    existing_user = db.query(User).filter(User.email == user_info["email"]).first()
    
    if existing_user:
        # Update details in case they changed (including google_id to support sandbox name bypasses)
        existing_user.google_id = user_info["google_id"]
        existing_user.name = user_info["name"]
        existing_user.picture = user_info["picture"]
        db.commit()
        db.refresh(existing_user)
        user_record = existing_user
    else:
        # Create a new user record
        new_user = User(
            google_id=user_info["google_id"],
            email=user_info["email"],
            name=user_info["name"],
            picture=user_info["picture"]
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        user_record = new_user

    return {
        "status": "success",
        "message": "Authentication successful",
        "user": {
            "id": user_record.id,
            "google_id": user_record.google_id,
            "email": user_record.email,
            "name": user_record.name,
            "picture": user_record.picture
        }
    }
