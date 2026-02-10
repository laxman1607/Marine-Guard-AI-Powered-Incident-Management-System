from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, File, Form, HTTPException, status, UploadFile, Body
from pydantic import BaseModel
from bson import ObjectId

from ..dependencies import get_current_user
from ..schemas import IncidentResponse, IncidentList
from ..services.incidents import (
    save_incident_document, store_image, get_user_incidents, 
    get_all_incidents, update_incident_status
)
from ..services.nlp import classify_incident, get_model_info
from ..database import is_database_available

router = APIRouter(prefix="/incidents", tags=["incidents"])


@router.post("/classify", response_model=IncidentResponse)
async def classify_incident_report(
    description: str = Form(...),
    latitude: float = Form(...),
    longitude: float = Form(...),
    name: str = Form(""),
    image: UploadFile | None = File(None),
    current_user=Depends(get_current_user),
):
    if not is_database_available():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable. Please try again later."
        )
    
    try:
        # Use the ML model for classification
        classification_result = classify_incident(description, name)
        
        if isinstance(classification_result, dict):
            # ML model returned detailed results with confidence
            incident_class = classification_result['threat']
            severity = classification_result['severity']
            confidence_scores = {
                'threat_confidence': classification_result.get('threat_confidence'),
                'severity_confidence': classification_result.get('severity_confidence')
            }
        else:
            # Fallback classification returned simple tuple
            incident_class, severity = classification_result
            confidence_scores = None

        # Upload image to Cloudinary and process with object detection
        image_path = None
        annotated_image_path = None
        detection_results = None
        
        if image:
            image_result = await store_image(image)
            if not image_result:
                # If Cloudinary upload fails, raise an error since we're not using local fallback
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Failed to upload image to cloud storage"
                )
            
            # Extract the image paths and detection results
            image_path = image_result["image_url"]
            annotated_image_path = image_result["annotated_image_url"]
            detection_results = image_result["detection_results"]

        document = {
            "name": name,
            "description": description,
            "latitude": latitude,
            "longitude": longitude,
            "incident_class": incident_class,
            "severity": severity,
            "reporter_id": current_user["id"],
            "image_path": image_path,
            "annotated_image_path": annotated_image_path,
            "detection_results": detection_results,
            "created_at": datetime.utcnow(),
        }

        saved = await save_incident_document(document)

        return IncidentResponse(
            incident_class=incident_class,
            severity=severity,
            incident_id=str(saved["_id"]),
            confidence_scores=confidence_scores,
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process incident report"
        )


@router.get("/model-info")
async def get_classification_model_info():
    """Get information about the current classification model"""
    return get_model_info()


@router.get("/list", response_model=IncidentList)
async def list_incidents(current_user=Depends(get_current_user)):
    """Get all incidents for the current user"""
    if not is_database_available():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable. Please try again later."
        )
    
    try:
        # Check if the user is an NGO/validator or higher role
        is_admin = current_user.get("role") in ["validator", "researcher", "policy_maker"]
        
        if is_admin:
            # For NGOs and higher roles, return all incidents
            incidents = await get_all_incidents()
        else:
            # For citizens, only return their own incidents
            incidents = await get_user_incidents(current_user["id"])
        
        # Convert ObjectId to string for JSON serialization
        for incident in incidents:
            incident["id"] = str(incident.pop("_id"))
        
        return {"incidents": incidents}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to list incidents: {str(e)}"
        )

@router.post("/update-status/{incident_id}")
async def update_status(
    incident_id: str,
    data: dict = Body(...),
    current_user=Depends(get_current_user),
):
    """
    Update the status of an incident (validated, rejected, investigating)
    
    Request body format:
    {
      "status": "validated" | "rejected" | "investigating",
      "comment": "Optional explanation for the status change" (optional)
    }
    """
    if not is_database_available():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable. Please try again later."
        )
    
    # Check if the user is a validator or higher role
    if current_user.get("role") not in ["validator", "researcher", "policy_maker"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only validators can update incident status"
        )
    
    # Extract status and optional comment from request body
    if not data or "status" not in data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing required field 'status' in request body"
        )
    
    incident_status = data["status"]
    comment = data.get("comment")  # Optional field
    
    # Validate the status value
    if incident_status not in ["validated", "rejected", "investigating"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid status. Must be one of: validated, rejected, investigating"
        )
    
    try:
        success = await update_incident_status(
            incident_id=incident_id,
            status=incident_status,
            validator_id=current_user["id"],
            comment=comment
        )
        
        if success:
            response_message = f"Incident status updated to {incident_status}"
            if comment:
                response_message += " with comment"
            return {"message": response_message}
        else:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Incident not found or could not be updated"
            )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update incident status: {str(e)}"
        )


@router.post("/test-classify")
async def test_classification(
    description: str = Form(...),
    name: str = Form(""),
):
    """Test endpoint for classification without saving to database"""
    try:
        classification_result = classify_incident(description, name)
        
        if isinstance(classification_result, dict):
            return {
                "threat": classification_result['threat'],
                "severity": classification_result['severity'],
                "confidence_scores": {
                    'threat_confidence': classification_result.get('threat_confidence'),
                    'severity_confidence': classification_result.get('severity_confidence')
                },
                "model_type": "machine_learning"
            }
        else:
            threat, severity = classification_result
            return {
                "threat": threat,
                "severity": severity,
                "model_type": "rule_based_fallback"
            }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Classification failed: {str(e)}"
        )
