"""
Scoring engine: computes all evaluation metrics and produces a final weighted score.
"""
import re
import json
from evaluation.embeddings import compute_similarity
from evaluation.hallucination import compute_hallucination_score


def compute_keyword_accuracy(response: str, expected_answer: str) -> float:
    """
    Compute keyword overlap accuracy between response and expected answer.
    Returns 0-1 score.
    """
    if not expected_answer:
        return 0.0

    expected_words = set(re.findall(r'\b\w{3,}\b', expected_answer.lower()))
    response_words = set(re.findall(r'\b\w{3,}\b', response.lower()))

    if not expected_words:
        return 0.0

    overlap = expected_words.intersection(response_words)
    return len(overlap) / len(expected_words)


def compute_completeness(response: str, expected_answer: str) -> float:
    """
    Assess how complete the response is relative to expected answer.
    Checks coverage of key concepts/phrases.
    """
    if not expected_answer:
        # Without expected answer, use response length as a proxy
        word_count = len(response.split())
        if word_count < 5:
            return 0.2
        elif word_count < 20:
            return 0.5
        elif word_count < 100:
            return 0.7
        return 0.8

    # Split expected into key phrases (sentences or comma-separated)
    expected_parts = re.split(r'[.,;]', expected_answer)
    expected_parts = [p.strip() for p in expected_parts if len(p.strip()) > 3]

    if not expected_parts:
        return 0.5

    covered = 0
    response_lower = response.lower()
    for part in expected_parts:
        keywords = set(re.findall(r'\b\w{3,}\b', part.lower()))
        if not keywords:
            continue
        part_words_in_response = sum(1 for w in keywords if w in response_lower)
        if part_words_in_response / len(keywords) >= 0.5:
            covered += 1

    return covered / len(expected_parts)


def compute_relevance(response: str, prompt: str) -> float:
    """
    Assess how relevant the response is to the original prompt.
    Uses semantic similarity between prompt and response.
    """
    if not prompt or not response:
        return 0.0

    return compute_similarity(prompt, response)


def evaluate_response(
    response_text: str,
    expected_answer: str = None,
    prompt_text: str = None,
) -> dict:
    """
    Run all evaluation metrics on a response and compute final weighted score.

    Weights:
    - Accuracy (keyword overlap):     25%
    - Semantic similarity:            30%
    - Hallucination risk (inverted):  20%
    - Completeness:                   15%
    - Relevance:                      10%

    Returns dict with all scores and details.
    """
    # 1) Accuracy via keyword overlap
    accuracy = compute_keyword_accuracy(response_text, expected_answer) if expected_answer else 0.0

    # 2) Semantic similarity
    similarity = compute_similarity(response_text, expected_answer) if expected_answer else 0.0

    # 3) Hallucination detection
    hallucination_result = compute_hallucination_score(response_text, expected_answer)
    hallucination_risk = hallucination_result["hallucination_risk"]

    # 4) Completeness
    completeness = compute_completeness(response_text, expected_answer)

    # 5) Relevance to prompt
    relevance = compute_relevance(response_text, prompt_text) if prompt_text else 0.0

    # Final weighted score (hallucination is inverted: lower risk = higher score)
    final_score = (
        accuracy * 0.25 +
        similarity * 0.30 +
        (1.0 - hallucination_risk) * 0.20 +
        completeness * 0.15 +
        relevance * 0.10
    )

    details = {
        "hallucination_details": hallucination_result,
        "has_expected_answer": expected_answer is not None and len(expected_answer) > 0,
    }

    return {
        "accuracy_score": round(accuracy, 4),
        "similarity_score": round(similarity, 4),
        "hallucination_score": round(hallucination_risk, 4),
        "completeness_score": round(completeness, 4),
        "relevance_score": round(relevance, 4),
        "final_score": round(final_score, 4),
        "details": json.dumps(details),
    }
