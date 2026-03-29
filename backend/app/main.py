from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .auth import router as auth_router, pwd_context
from .mikrotik import router as mikrotik_router
from .db import init_db, AsyncSessionLocal, User
from sqlalchemy import select
import os

app = FastAPI(title="MikroTik Dashboard API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/auth", tags=["auth"])
app.include_router(mikrotik_router, prefix="/mikrotik", tags=["mikrotik"])

@app.on_event("startup")
async def startup():
    await init_db()
    initial_user = os.getenv("INITIAL_USER", "admin")
    initial_password = os.getenv("INITIAL_PASSWORD", "admin123")
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(User).where(User.username == initial_user))
        if not result.scalar_one_or_none():
            user = User(
                username=initial_user,
                hashed_password=pwd_context.hash(initial_password)
            )
            db.add(user)
            await db.commit()

@app.get("/health")
def health():
    return {"status": "ok", "service": "mikrotik-dashboard"}
