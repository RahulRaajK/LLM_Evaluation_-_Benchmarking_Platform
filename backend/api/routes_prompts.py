"""
API routes for prompt testing.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from database.connection import get_db
from database.models import Prompt, Response, Evaluation
from evaluation.model_runner import run_inference
from evaluation.scoring import evaluate_response
from api.routes_models import get_or_create_model

router = APIRouter(prefix="/api", tags=["Prompts"])


class RunPromptRequest(BaseModel):
    prompt: str
    models: list[str]
    expected_answer: Optional[str] = None
    category: Optional[str] = None


class RunPromptResponse(BaseModel):
    prompt_id: int
    results: list[dict]


@router.post("/run_prompt")
async def run_prompt(request: RunPromptRequest, db: Session = Depends(get_db)):
    """
    Send a prompt to one or more models, evaluate responses, and store results.
    """
    if not request.models:
        raise HTTPException(status_code=400, detail="At least one model must be selected")

    # Create or find prompt
    prompt = Prompt(
        prompt_text=request.prompt,
        category=request.category,
        expected_answer=request.expected_answer,
    )
    db.add(prompt)
    db.commit()
    db.refresh(prompt)

    results = []
    for model_name in request.models:
        # Get or create model record
        model_type = "cloud" if "cloud" in model_name.lower() else "local"
        model = get_or_create_model(db, model_name, model_type)

        # Run inference
        inference_result = await run_inference(model_name, request.prompt)

        if not inference_result["success"]:
            results.append({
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

        # Evaluate response
        eval_scores = evaluate_response(
            response_text=inference_result["response_text"],
            expected_answer=request.expected_answer,
            prompt_text=request.prompt,
        )

        # Store evaluation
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

        results.append({
            "model": model_name,
            "success": True,
            "response_text": inference_result["response_text"],
            "response_time_ms": inference_result.get("response_time_ms", 0),
            "token_count": inference_result.get("token_count", 0),
            "scores": {
                "accuracy": eval_scores["accuracy_score"],
                "similarity": eval_scores["similarity_score"],
                "hallucination_risk": eval_scores["hallucination_score"],
                "completeness": eval_scores["completeness_score"],
                "relevance": eval_scores["relevance_score"],
                "final_score": eval_scores["final_score"],
            },
        })

    return {"prompt_id": prompt.prompt_id, "results": results}


@router.get("/prompts")
def get_prompts(
    category: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
):
    """List tested prompts with optional category filter."""
    query = db.query(Prompt)
    if category:
        query = query.filter(Prompt.category == category)
    prompts = query.order_by(Prompt.created_at.desc()).offset(offset).limit(limit).all()

    return {
        "prompts": [
            {
                "prompt_id": p.prompt_id,
                "prompt_text": p.prompt_text,
                "category": p.category,
                "expected_answer": p.expected_answer,
                "created_at": str(p.created_at),
                "response_count": len(p.responses),
            }
            for p in prompts
        ]
    }
