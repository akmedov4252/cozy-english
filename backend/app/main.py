from fastapi import FastAPI

from app import ai_routes, auth, content
from app.config import jwt_secret

jwt_secret()  # refuse to start without a usable secret

app = FastAPI(title="cozy english")
app.include_router(auth.router)
app.include_router(content.router)
app.include_router(ai_routes.router)
