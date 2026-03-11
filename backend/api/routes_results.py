"""
API routes for results, leaderboard, and comparisons.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from database.connection import get_db
from database.models import Model, Prompt, Response, Evaluation

router = APIRouter(prefix="/api/results", tags=["Results"])


@router.get("")
def get_results(
    model_name: Optional[str] = None,
    category: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
):
    """
    Retrieve evaluation results with optional filters.
    """
    query = (
        db.query(
            Evaluation,
            Response,
            Model,
            Prompt,
        )
        .join(Response, Evaluation.response_id == Response.response_id)
        .join(Model, Response.model_id == Model.model_id)
        .join(Prompt, Response.prompt_id == Prompt.prompt_id)
    )

    if model_name:
        query = query.filter(Model.model_name == model_name)
    if category:
        query = query.filter(Prompt.category == category)

    results = query.order_by(Evaluation.created_at.desc()).offset(offset).limit(limit).all()

    return {
        "results": [
            {
                "evaluation_id": ev.evaluation_id,
                "model_name": model.model_name,
                "model_type": model.model_type,
                "prompt_text": prompt.prompt_text,
                "category": prompt.category,
                "expected_answer": prompt.expected_answer,
                "response_text": resp.response_text,
                "response_time_ms": resp.response_time_ms,
                "token_count": resp.token_count,
                "scores": {
                    "accuracy": ev.accuracy_score,
                    "similarity": ev.similarity_score,
                    "hallucination_risk": ev.hallucination_score,
                    "completeness": ev.completeness_score,
                    "relevance": ev.relevance_score,
                    "final_score": ev.final_score,
                },
                "timestamp": str(resp.timestamp),
            }
            for ev, resp, model, prompt in results
        ],
        "count": len(results),
    }


@router.get("/leaderboard")
def get_leaderboard(db: Session = Depends(get_db)):
    """
    Aggregated model rankings based on average scores across all evaluations.
    """
    leaderboard = (
        db.query(
            Model.model_name,
            Model.model_type,
            func.count(Evaluation.evaluation_id).label("total_evaluations"),
            func.round(func.avg(Evaluation.accuracy_score), 4).label("avg_accuracy"),
            func.round(func.avg(Evaluation.similarity_score), 4).label("avg_similarity"),
            func.round(func.avg(Evaluation.hallucination_score), 4).label("avg_hallucination"),
            func.round(func.avg(Evaluation.completeness_score), 4).label("avg_completeness"),
            func.round(func.avg(Evaluation.relevance_score), 4).label("avg_relevance"),
            func.round(func.avg(Evaluation.final_score), 4).label("avg_final_score"),
            func.round(func.avg(Response.response_time_ms), 0).label("avg_response_time_ms"),
        )
        .join(Response, Evaluation.response_id == Response.response_id)
        .join(Model, Response.model_id == Model.model_id)
        .group_by(Model.model_name, Model.model_type)
        .order_by(func.avg(Evaluation.final_score).desc())
        .all()
    )

    return {
        "leaderboard": [
            {
                "rank": idx + 1,
                "model_name": row.model_name,
                "model_type": row.model_type,
                "total_evaluations": row.total_evaluations,
                "avg_accuracy": float(row.avg_accuracy or 0),
                "avg_similarity": float(row.avg_similarity or 0),
                "avg_hallucination": float(row.avg_hallucination or 0),
                "avg_completeness": float(row.avg_completeness or 0),
                "avg_relevance": float(row.avg_relevance or 0),
                "avg_final_score": float(row.avg_final_score or 0),
                "avg_response_time_ms": int(row.avg_response_time_ms or 0),
            }
            for idx, row in enumerate(leaderboard)
        ]
    }


@router.get("/compare")
def compare_models(
    models: str = Query(..., description="Comma-separated model names"),
    db: Session = Depends(get_db),
):
    """
    Side-by-side comparison of specified models.
    """
    model_names = [m.strip() for m in models.split(",")]

    comparison = {}
    for name in model_names:
        stats = (
            db.query(
                func.count(Evaluation.evaluation_id).label("total"),
                func.round(func.avg(Evaluation.accuracy_score), 4).label("avg_accuracy"),
                func.round(func.avg(Evaluation.similarity_score), 4).label("avg_similarity"),
                func.round(func.avg(Evaluation.hallucination_score), 4).label("avg_hallucination"),
                func.round(func.avg(Evaluation.completeness_score), 4).label("avg_completeness"),
                func.round(func.avg(Evaluation.relevance_score), 4).label("avg_relevance"),
                func.round(func.avg(Evaluation.final_score), 4).label("avg_final_score"),
                func.round(func.avg(Response.response_time_ms), 0).label("avg_response_time"),
            )
            .join(Response, Evaluation.response_id == Response.response_id)
            .join(Model, Response.model_id == Model.model_id)
            .filter(Model.model_name == name)
            .first()
        )

        comparison[name] = {
            "total_evaluations": stats.total or 0,
            "avg_accuracy": float(stats.avg_accuracy or 0),
            "avg_similarity": float(stats.avg_similarity or 0),
            "avg_hallucination": float(stats.avg_hallucination or 0),
            "avg_completeness": float(stats.avg_completeness or 0),
            "avg_relevance": float(stats.avg_relevance or 0),
            "avg_final_score": float(stats.avg_final_score or 0),
            "avg_response_time_ms": int(stats.avg_response_time or 0),
        }

    return {"comparison": comparison}


@router.get("/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    """
    Summary statistics for the dashboard.
    """
    total_models = db.query(func.count(Model.model_id)).scalar() or 0
    total_prompts = db.query(func.count(Prompt.prompt_id)).scalar() or 0
    total_responses = db.query(func.count(Response.response_id)).scalar() or 0
    total_evaluations = db.query(func.count(Evaluation.evaluation_id)).scalar() or 0
    avg_final_score = db.query(func.round(func.avg(Evaluation.final_score), 4)).scalar()
    avg_hallucination = db.query(func.round(func.avg(Evaluation.hallucination_score), 4)).scalar()
    avg_response_time = db.query(func.round(func.avg(Response.response_time_ms), 0)).scalar()

    # Recent evaluations
    recent = (
        db.query(Evaluation, Response, Model, Prompt)
        .join(Response, Evaluation.response_id == Response.response_id)
        .join(Model, Response.model_id == Model.model_id)
        .join(Prompt, Response.prompt_id == Prompt.prompt_id)
        .order_by(Evaluation.created_at.desc())
        .limit(10)
        .all()
    )

    return {
        "total_models": total_models,
        "total_prompts": total_prompts,
        "total_responses": total_responses,
        "total_evaluations": total_evaluations,
        "avg_final_score": float(avg_final_score or 0),
        "avg_hallucination": float(avg_hallucination or 0),
        "avg_response_time_ms": int(avg_response_time or 0),
        "recent_evaluations": [
            {
                "model_name": model.model_name,
                "prompt_text": prompt.prompt_text[:80] + "..." if len(prompt.prompt_text) > 80 else prompt.prompt_text,
                "final_score": ev.final_score,
                "hallucination_risk": ev.hallucination_score,
                "timestamp": str(resp.timestamp),
            }
            for ev, resp, model, prompt in recent
        ],
    }
