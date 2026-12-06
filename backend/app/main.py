from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import Base, engine
from .errors import register_error_handlers
from .routers import auth, users


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Need refactor with Alembic
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="Fullstack JWT Auth", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.client_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_error_handlers(app)
app.include_router(auth.router)
app.include_router(users.router)
