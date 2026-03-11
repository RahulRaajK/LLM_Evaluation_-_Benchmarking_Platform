"""
AI LLM Evaluation & Benchmarking Platform — FastAPI Backend
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database.connection import engine, Base
from database.init_db import init as init_database
from api.routes_models import router as models_router
from api.routes_prompts import router as prompts_router
from api.routes_benchmark import router as benchmark_router
from api.routes_results import router as results_router
from api.routes_datasets import router as datasets_router

# Initialize database on startup
try:
    init_database()
except Exception as e:
    print(f"⚠️ Database initialization warning: {e}")

app = FastAPI(
    title="LLM Evaluation & Benchmarking API",
    description="Automatically test, evaluate, and benchmark LLMs using Ollama",
    version="1.0.0",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(models_router)
app.include_router(prompts_router)
app.include_router(benchmark_router)
app.include_router(results_router)
app.include_router(datasets_router)


@app.get("/")
def root():
    return {
        "name": "LLM Evaluation & Benchmarking API",
        "version": "1.0.0",
        "docs": "/docs",
    }


@app.get("/health")
def health():
    return {"status": "ok"}
