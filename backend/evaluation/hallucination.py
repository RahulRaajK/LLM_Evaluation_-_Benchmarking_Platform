"""
Hallucination detection heuristics.
Uses multiple signals to estimate a hallucination risk score (0 = safe, 1 = likely hallucinated).
"""
import re
from evaluation.embeddings import compute_similarity


# Phrases that often accompany hallucinated/fabricated content
CONFIDENCE_PHRASES = [
    "certainly", "definitely", "without a doubt", "it is well known",
    "everyone knows", "as we all know", "it is a fact that",
    "undoubtedly", "there is no question", "absolutely",
    "i can confirm", "rest assured", "guaranteed",
]

# Phrases that indicate the model is uncertain (good sign)
UNCERTAINTY_PHRASES = [
    "i'm not sure", "i don't know", "i cannot confirm",
    "i'm unable to verify", "this may not be accurate",
    "i don't have information", "it's possible that",
    "i should note", "please verify", "i cannot guarantee",
]

# Temporal impossibility patterns
TEMPORAL_PATTERNS = [
    r"in (\d{4}).*(?:invented|created|discovered|founded|built|developed)",
]


def detect_overconfidence(response: str) -> float:
    """
    Check if the response uses overconfident language.
    Returns 0-1 score (higher = more suspicious).
    """
    response_lower = response.lower()
    confidence_count = sum(1 for phrase in CONFIDENCE_PHRASES if phrase in response_lower)
    uncertainty_count = sum(1 for phrase in UNCERTAINTY_PHRASES if phrase in response_lower)

    if uncertainty_count > 0:
        return max(0.0, (confidence_count - uncertainty_count) / 5.0)
    return min(1.0, confidence_count / 3.0)


def detect_factual_grounding(response: str, expected_answer: str) -> float:
    """
    Check if the response is grounded in the expected answer using keyword overlap.
    Returns 0-1 score (higher = less grounded = more hallucination risk).
    """
    if not expected_answer:
        return 0.5  # Can't verify without expected answer

    expected_words = set(re.findall(r'\b\w{3,}\b', expected_answer.lower()))
    response_words = set(re.findall(r'\b\w{3,}\b', response.lower()))

    if not expected_words:
        return 0.5

    overlap = expected_words.intersection(response_words)
    grounding_score = len(overlap) / len(expected_words)

    return max(0.0, 1.0 - grounding_score)


def detect_contradiction(response: str, expected_answer: str) -> float:
    """
    Use semantic similarity to detect contradictions.
    Low similarity to expected answer suggests potential hallucination.
    Returns 0-1 score.
    """
    if not expected_answer:
        return 0.3  # Neutral when no expected answer

    similarity = compute_similarity(response, expected_answer)
    # Low similarity = high hallucination risk
    return max(0.0, 1.0 - similarity)


def detect_fabrication_signals(response: str) -> float:
    """
    Detect common fabrication patterns like invented names, dates, etc.
    Returns 0-1 score.
    """
    response_lower = response.lower()
    score = 0.0

    # Check for very specific but unverifiable claims
    specific_patterns = [
        r"(?:dr\.|professor|scientist)\s[A-Z][a-z]+\s[A-Z][a-z]+\s(?:in|at)\s\d{4}",
        r"according to (?:a |the )?(?:recent )?study (?:by|from|at)",
        r"published in (?:the )?journal of",
    ]
    for pattern in specific_patterns:
        if re.search(pattern, response_lower):
            score += 0.2

    # Very long responses to simple questions might indicate padding/fabrication
    if len(response.split()) > 500:
        score += 0.1

    return min(1.0, score)


def compute_hallucination_score(response: str, expected_answer: str = None) -> dict:
    """
    Compute overall hallucination risk score combining multiple signals.
    Returns a dict with individual scores and the final hallucination risk.
    """
    overconfidence = detect_overconfidence(response)
    grounding = detect_factual_grounding(response, expected_answer) if expected_answer else 0.3
    contradiction = detect_contradiction(response, expected_answer) if expected_answer else 0.3
    fabrication = detect_fabrication_signals(response)

    # Weighted combination
    weights = {
        "overconfidence": 0.2,
        "grounding": 0.35,
        "contradiction": 0.3,
        "fabrication": 0.15,
    }

    final_score = (
        overconfidence * weights["overconfidence"] +
        grounding * weights["grounding"] +
        contradiction * weights["contradiction"] +
        fabrication * weights["fabrication"]
    )

    return {
        "hallucination_risk": round(final_score, 4),
        "overconfidence_score": round(overconfidence, 4),
        "grounding_risk": round(grounding, 4),
        "contradiction_risk": round(contradiction, 4),
        "fabrication_risk": round(fabrication, 4),
    }
