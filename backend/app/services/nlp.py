import logging
from typing import Tuple, Union, Dict
from .ml_model import predict_incident, get_classifier

logger = logging.getLogger(__name__)

def classify_incident(description: str, name: str = "") -> Union[Tuple[str, str], Dict]:
    """
    Classify incident using trained ML model.
    Falls back to rule-based classification if ML model is not available.
    
    Args:
        description: The incident description
        name: The incident name/title (optional)
    
    Returns:
        Dict with ML results including confidence, or Tuple of (incident_class, severity) for fallback
    """
    try:
        # Try to use ML model
        classifier = get_classifier()
        if classifier.is_trained or classifier.load_models():
            result = predict_incident(description, name)
            return result  # Return full dict with confidence scores
        else:
            logger.warning("ML model not available, using fallback classification")
            return _fallback_classify(description)
    except Exception as e:
        logger.error(f"Error in ML classification: {e}")
        return _fallback_classify(description)

def _fallback_classify(description: str) -> Tuple[str, str]:
    """
    Fallback rule-based classification when ML model is not available.
    """
    description_lower = description.lower()
    
    # Determine threat type
    oil_keywords = ['oil', 'fuel', 'diesel', 'gasoline', 'petroleum', 'crude', 'spill']
    chemical_keywords = ['chemical', 'acid', 'toxic', 'hazardous', 'styrene', 'acetic']
    
    if any(keyword in description_lower for keyword in chemical_keywords):
        threat = "Chemical"
    elif any(keyword in description_lower for keyword in oil_keywords):
        threat = "Oil"
    else:
        threat = "Other"
    
    # Determine severity
    high_severity_keywords = [
        'major', 'massive', 'explosion', 'fire', 'fatality', 'death', 
        'significant', 'extensive', 'severe', 'critical', 'emergency',
        'disaster', 'thousands', 'gallons', 'barrels'
    ]
    
    medium_severity_keywords = [
        'moderate', 'contained', 'limited', 'hundreds', 'investigation', 
        'response', 'cleanup', 'leak'
    ]
    
    low_severity_keywords = [
        'minor', 'small', 'trace', 'minimal', 'observation', 'potential',
        'suspected', 'no injuries', 'no damage'
    ]
    
    if any(keyword in description_lower for keyword in high_severity_keywords):
        severity = "high"
    elif any(keyword in description_lower for keyword in medium_severity_keywords):
        severity = "medium"
    elif any(keyword in description_lower for keyword in low_severity_keywords):
        severity = "low"
    else:
        # Default based on threat type
        if threat == "Chemical":
            severity = "high"
        elif threat == "Oil":
            severity = "medium"
        else:
            severity = "low"
    
    return threat, severity

def get_model_info():
    """Get information about the current model status"""
    try:
        classifier = get_classifier()
        if classifier.is_trained or classifier.load_models():
            return {
                "model_available": True,
                "model_type": "machine_learning",
                "status": "active"
            }
        else:
            return {
                "model_available": False,
                "model_type": "rule_based_fallback",
                "status": "fallback"
            }
    except Exception as e:
        return {
            "model_available": False,
            "model_type": "rule_based_fallback",
            "status": "error",
            "error": str(e)
        }
