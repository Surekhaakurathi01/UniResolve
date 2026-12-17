from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from app.config import settings
from app.database import Base, engine, SessionLocal
from app import models
from app.services.analysis import seed_departments
from app.routers import auth, ai, cases, departments, notifications, admin, meta, attachments

app=FastAPI(title=settings.app_name,description="UniResolve student case management and department routing API",version="2.0.0")
app.add_middleware(CORSMiddleware,allow_origins=settings.cors_origins,allow_credentials=True,allow_methods=["*"],allow_headers=["*"])

@app.on_event("startup")
def startup():
    # Convenience for local development only. For an existing Railway schema,
    # inspect/migrate it first; create_all does not alter existing tables.
    Base.metadata.create_all(bind=engine)
    db=SessionLocal()
    try: seed_departments(db)
    finally: db.close()

@app.get("/")
def root(): return {"message":"UniResolve API is running","docs":"/docs","version":"2.0.0"}

@app.get("/health")
def health():
    try:
        with engine.connect() as c: c.execute(text("SELECT 1"))
        return {"status":"ok","database":"connected"}
    except Exception:
        return {"status":"degraded","database":"unavailable"}

for router in [auth.router,ai.router,cases.router,departments.router,notifications.router,admin.router,meta.router,attachments.router]:
    app.include_router(router,prefix="/api/v1")
