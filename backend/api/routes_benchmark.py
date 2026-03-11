"""
API routes for benchmark testing (batch mode).
"""
import asyncio
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from database.connection import get_db
from database.models import Dataset, DatasetItem, Prompt, Response, Evaluation
from evaluation.model_runner import run_inference
from evaluation.scoring import evaluate_response
from api.routes_models import get_or_create_model

router = APIRouter(prefix="/api", tags=["Benchmark"])


class RunBenchmarkRequest(BaseModel):
    dataset_id: int
    models: list[str]


@router.post("/run_benchmark")
async def run_benchmark(request: RunBenchmarkRequest, db: Session = Depends(get_db)):
    """
    Run all items in a dataset against selected models.
    Evaluates each response and stores all results.
    """
    # Fetch dataset
    dataset = db.query(Dataset).filter(Dataset.dataset_id == request.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    items = db.query(DatasetItem).filter(DatasetItem.dataset_id == request.dataset_id).all()
    if not items:
        raise HTTPException(status_code=400, detail="Dataset has no items")

    if not request.models:
        raise HTTPException(status_code=400, detail="At least one model must be selected")

    total_tests = len(items) * len(request.models)
    completed = 0
    all_results = []

    for item in items:
        # Create prompt record from dataset item
        prompt = Prompt(
            prompt_text=item.question,
            category=item.category,
            expected_answer=item.expected_answer,
        )
        db.add(prompt)
        db.commit()
        db.refresh(prompt)

        item_results = {"question": item.question, "category": item.category, "models": []}

        for model_name in request.models:
            model_type = "cloud" if "cloud" in model_name.lower() else "local"
            model = get_or_create_model(db, model_name, model_type)

            # Run inference
            inference_result = await run_inference(model_name, item.question)
            completed += 1

            if not inference_result["success"]:
                item_results["models"].append({
                    "model": model_name,
                    "success": False,
                    "error": inference_result.get("error", "Unknown error"),
                })
                continue

            # Store response
            response = Response(
                model_id=model.model_id,
                prompt_id=prompt.prompt_id,
                response_text=inference_result["response_text"],
                response_time_ms=inference_result.get("response_time_ms", 0),
                token_count=inference_result.get("token_count", 0),
            )
            db.add(response)
            db.commit()
            db.refresh(response)

            # Evaluate
            eval_scores = evaluate_response(
                response_text=inference_result["response_text"],
                expected_answer=item.expected_answer,
                prompt_text=item.question,
            )

            evaluation = Evaluation(
                response_id=response.response_id,
                accuracy_score=eval_scores["accuracy_score"],
                similarity_score=eval_scores["similarity_score"],
                hallucination_score=eval_scores["hallucination_score"],
                completeness_score=eval_scores["completeness_score"],
                relevance_score=eval_scores["relevance_score"],
                final_score=eval_scores["final_score"],
                details=eval_scores["details"],
            )
            db.add(evaluation)
            db.commit()

            item_results["models"].append({
                "model": model_name,
                "success": True,
                "response_text": inference_result["response_text"][:200] + "...",
                "response_time_ms": inference_result.get("response_time_ms", 0),
                "scores": {
                    "accuracy": eval_scores["accuracy_score"],
                    "similarity": eval_scores["similarity_score"],
                    "hallucination_risk": eval_scores["hallucination_score"],
                    "completeness": eval_scores["completeness_score"],
                    "relevance": eval_scores["relevance_score"],
                    "final_score": eval_scores["final_score"],
                },
            })

        all_results.append(item_results)

    return {
        "dataset": dataset.name,
        "total_tests": total_tests,
        "completed": completed,
        "results": all_results,
    }
