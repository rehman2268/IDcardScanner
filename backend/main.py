import json
import os
from io import BytesIO

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile, status
from fastapi.responses import JSONResponse
from PIL import Image, UnidentifiedImageError
from starlette.concurrency import run_in_threadpool

from auth import create_token, read_token
from config import APP_PASSWORD, APP_USERNAME, COOKIE_NAME, MAX_IMAGE_BYTES
from extractor import extract_card

app = FastAPI(title='CardScan API')


@app.post('/login')
async def login(payload: dict, request: Request):
    username = payload.get('username')
    password = payload.get('password')
    if username != APP_USERNAME or password != APP_PASSWORD:
        raise HTTPException(status_code=401, detail='Wrong username or password')

    token = create_token(username)
    response = JSONResponse({'username': username})
    response.set_cookie(
        COOKIE_NAME,
        token,
        httponly=True,
        samesite='lax',
        secure=os.getenv('ENVIRONMENT') == 'production',
        max_age=7 * 24 * 60 * 60,
        path='/',
    )
    return response


@app.post('/logout')
async def logout():
    response = JSONResponse({'ok': True})
    response.delete_cookie(COOKIE_NAME, path='/')
    return response


@app.get('/me')
async def me(request: Request):
    username = read_token(request)
    return {'username': username}


@app.post('/extract')
async def extract(request: Request, image: UploadFile = File(...), extra_fields: str = Form('[]')):
    read_token(request)

    try:
        extra_list = json.loads(extra_fields)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail='extra_fields must be valid JSON')
    if not isinstance(extra_list, list) or not all(isinstance(item, str) for item in extra_list):
        raise HTTPException(status_code=400, detail='extra_fields must be a JSON string list')
    if len(extra_list) > 20:
        raise HTTPException(status_code=400, detail='At most 20 extra fields are allowed')
    if any(len(item) > 50 for item in extra_list):
        raise HTTPException(status_code=400, detail='Extra field names must be 50 characters or less')

    image_bytes = await image.read()
    if len(image_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail='Image must be 10 MB or smaller')

    try:
        with Image.open(BytesIO(image_bytes)) as pil_image:
            pil_format = pil_image.format
            pil_image.verify()
    except (UnidentifiedImageError, OSError):
        raise HTTPException(status_code=400, detail='Bad image file')

    if pil_format not in {'JPEG', 'PNG', 'WEBP'}:
        raise HTTPException(status_code=400, detail='Choose a JPG, PNG, or WEBP image')

    try:
        result = await run_in_threadpool(extract_card, image_bytes, extra_list)
    except RuntimeError:
        raise HTTPException(status_code=500, detail='Local OCR could not process the card')

    if result.card_type == 'not_a_card':
        raise HTTPException(status_code=422, detail='The uploaded image is not an ID card')
    return result
