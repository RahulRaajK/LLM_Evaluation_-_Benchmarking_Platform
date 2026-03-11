"""
API routes for benchmark dataset management.
"""
import json
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from database.connection import get_db
from database.models import Dataset, DatasetItem

router = APIRouter(prefix="/api/datasets", tags=["Datasets"])


class CreateDatasetRequest(BaseModel):
    name: str
    description: Optional[str] = None


class AddItemRequest(BaseModel):
    question: str
    expected_answer: Optional[str] = None
    category: Optional[str] = None
    difficulty: Optional[str] = "medium"


class BulkAddItemsRequest(BaseModel):
    items: list[AddItemRequest]


@router.post("")
def create_dataset(request: CreateDatasetRequest, db: Session = Depends(get_db)):
    """Create a new benchmark dataset."""
    dataset = Dataset(name=request.name, description=request.description)
    db.add(dataset)
    db.commit()
    db.refresh(dataset)
    return {
        "dataset_id": dataset.dataset_id,
        "name": dataset.name,
        "description": dataset.description,
    }


@router.get("")
def list_datasets(db: Session = Depends(get_db)):
    """List all benchmark datasets."""
    datasets = db.query(Dataset).order_by(Dataset.created_at.desc()).all()
    return {
        "datasets": [
            {
                "dataset_id": d.dataset_id,
                "name": d.name,
                "description": d.description,
                "item_count": len(d.items),
                "created_at": str(d.created_at),
            }
            for d in datasets
        ]
    }


@router.get("/{dataset_id}")
def get_dataset(dataset_id: int, db: Session = Depends(get_db)):
    """Get a dataset with all its items."""
    dataset = db.query(Dataset).filter(Dataset.dataset_id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    return {
        "dataset_id": dataset.dataset_id,
        "name": dataset.name,
        "description": dataset.description,
        "created_at": str(dataset.created_at),
        "items": [
            {
                "item_id": item.item_id,
                "question": item.question,
                "expected_answer": item.expected_answer,
                "category": item.category,
                "difficulty": item.difficulty,
            }
            for item in dataset.items
        ],
    }


@router.post("/{dataset_id}/items")
def add_items(dataset_id: int, request: BulkAddItemsRequest, db: Session = Depends(get_db)):
    """Add items to a dataset."""
    dataset = db.query(Dataset).filter(Dataset.dataset_id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    added = []
    for item_req in request.items:
        item = DatasetItem(
            dataset_id=dataset_id,
            question=item_req.question,
            expected_answer=item_req.expected_answer,
            category=item_req.category,
            difficulty=item_req.difficulty,
        )
        db.add(item)
        db.commit()
        db.refresh(item)
        added.append({
            "item_id": item.item_id,
            "question": item.question,
        })

    return {"added": len(added), "items": added}


@router.delete("/{dataset_id}")
def delete_dataset(dataset_id: int, db: Session = Depends(get_db)):
    """Delete a dataset and all its items."""
    dataset = db.query(Dataset).filter(Dataset.dataset_id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    db.delete(dataset)
    db.commit()
    return {"message": f"Dataset '{dataset.name}' deleted successfully"}


@router.post("/import")
async def import_dataset(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Import a dataset from a JSON file."""
    try:
        content = await file.read()
        data = json.loads(content)

        dataset = Dataset(
            name=data.get("name", file.filename),
            description=data.get("description", ""),
        )
        db.add(dataset)
        db.commit()
        db.refresh(dataset)

        items_data = data.get("items", [])
        for item_data in items_data:
            item = DatasetItem(
                dataset_id=dataset.dataset_id,
                question=item_data.get("question", ""),
                expected_answer=item_data.get("expected_answer", ""),
                category=item_data.get("category", ""),
                difficulty=item_data.get("difficulty", "medium"),
            )
            db.add(item)

        db.commit()

        return {
            "dataset_id": dataset.dataset_id,
            "name": dataset.name,
            "items_imported": len(items_data),
        }
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid JSON file")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
