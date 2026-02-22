import os
from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv

load_dotenv()

JWT_SECRET = os.getenv("JWT_SECRET", "fallback_secret_change_this")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
JWT_EXPIRE_HOURS = int(os.getenv("JWT_EXPIRE_HOURS", "12"))

# bcrypt is used to hash passwords so they are never stored as plain text
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# This extracts the Bearer token from the Authorization header
security = HTTPBearer()


def hash_password(password):
    """Hash a plain text password using bcrypt"""
    return pwd_context.hash(password)


def verify_password(plain, hashed):
    """Check if a plain text password matches the hashed version"""
    return pwd_context.verify(plain, hashed)


def create_token(data):
    """
    Create a JWT token with expiration.
    This token is sent to the frontend after login
    and included in every admin API request.
    """
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(hours=JWT_EXPIRE_HOURS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)


def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """
    This is a FastAPI dependency.
    Any route that includes auth=Depends(verify_token)
    will REQUIRE a valid JWT token.
    If the token is missing or expired, it returns 401.
    """
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        username = payload.get("sub")
        role = payload.get("role", "staff")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return {"username": username, "role": role}
    except JWTError:
        raise HTTPException(
            status_code=401,
            detail="Token expired or invalid. Please login again."
        )