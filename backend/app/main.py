from fastapi import FastAPI

from app import auth
from app.config import jwt_secret

jwt_secret()  # refuse to start without a usable secret

app = FastAPI(title="cozy english")
app.include_router(auth.router)
