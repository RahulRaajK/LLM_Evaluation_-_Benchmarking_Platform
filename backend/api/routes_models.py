"""
API routes for model management.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database.connection import get_db
from database.models import Model
from evaluation.model_runner import list_available_models, check_ollama_status

router = APIRouter(prefix="/api/models", tags=["Models"])


@router.get("/status")
async def get_ollama_status():
    """Check Ollama connection status."""
    return await check_ollama_status()


@router.get("/available")
async def get_available_models():
    """Fetch all models available in Ollama (local + cloud)."""
    models = await list_available_models()
    return {"models": models, "count": len(models)}


@router.get("")
def get_stored_models(db: Session = Depends(get_db)):
    """List all models stored in the database."""
    models = db.query(Model).all()
    return {
        "models": [
            {
                "model_id": m.model_id,
                "model_name": m.model_name,
                "model_type": m.model_type,
                "parameters": m.parameters,
                "description": m.description,
            }
            for m in models
        ]
    }


def get_or_create_model(db: Session, model_name: str, model_type: str = "local") -> Model:
    """Get existing model or create a new one."""
    model = db.query(Model).filter(Model.model_name == model_name).first()
    if not model:
        model = Model(model_name=model_name, model_type=model_type)
        db.add(model)
        db.commit()
        db.refresh(model)
    return model
