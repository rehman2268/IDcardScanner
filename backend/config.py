import os

from dotenv import load_dotenv

load_dotenv()

APP_USERNAME = os.getenv('APP_USERNAME', '')
APP_PASSWORD = os.getenv('APP_PASSWORD', '')
JWT_SECRET = os.getenv('JWT_SECRET', '')
COOKIE_NAME = 'cardscan_token'
MAX_IMAGE_BYTES = 10 * 1024 * 1024
