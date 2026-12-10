from datetime import datetime, timedelta, timezone

import jwt
from fastapi import HTTPException, Request, status

from config import COOKIE_NAME, JWT_SECRET


def create_token(username: str) -> str:
    expires = datetime.now(timezone.utc) + timedelta(days=7)
    return jwt.encode({'sub': username, 'exp': expires}, JWT_SECRET, algorithm='HS256')


def read_token(request: Request) -> str:
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Not authenticated')
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=['HS256'])
        username = payload.get('sub')
        if not isinstance(username, str):
            raise ValueError
        return username
    except jwt.PyJWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Not authenticated')
