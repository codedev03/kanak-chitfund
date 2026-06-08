import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routers import health, groups, members, contributions, auctions, dashboard
from seed import seed_data

Base.metadata.create_all(bind=engine)
seed_data()

app = FastAPI(title="Chit Fund Manager API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(groups.router)
app.include_router(members.router)
app.include_router(contributions.router)
app.include_router(auctions.router)
app.include_router(dashboard.router)
