from pathlib import Path
from typing import Optional, Dict, Any, List, Union
from uuid import uuid4
import logging
import cloudinary
import cloudinary.uploader
import tempfile
import os
from datetime import datetime
import asyncio

from ..database import get_collection
from ..config import get_settings
from .image_processing import detect_objects_in_image

logger = logging.getLogger(__name__)
INCIDENTS_COLLECTION = "incidents"


async def save_incident_document(document: dict) -> dict:
    collection = get_collection(INCIDENTS_COLLECTION)
    result = await collection.insert_one(document)
    document["_id"] = result.inserted_id
    return document


async def get_user_incidents(user_id: str) -> list:
    """Get all incidents reported by a specific user"""
    collection = get_collection(INCIDENTS_COLLECTION)
    cursor = collection.find({"reporter_id": user_id}).sort("created_at", -1)
    return await cursor.to_list(length=None)


async def get_all_incidents() -> list:
    """Get all incidents in the database"""
    collection = get_collection(INCIDENTS_COLLECTION)
    cursor = collection.find().sort("created_at", -1)
    return await cursor.to_list(length=None)


async def update_incident_status(
    incident_id: str, 
    status: str, 
    validator_id: str, 
    comment: Optional[str] = None
) -> bool:
    """
    Update the status of an incident
    
    Args:
        incident_id: The ID of the incident to update
        status: The new status (validated, rejected, investigating)
        validator_id: The ID of the validator who updated the status
        comment: Optional comment from the validator explaining the decision
    
    Returns:
        True if the update was successful, False otherwise
    """
    try:
        collection = get_collection(INCIDENTS_COLLECTION)
        
        # Convert string ID to ObjectId
        from bson import ObjectId
        object_id = ObjectId(incident_id)
        
        # Prepare the update with status and validator information
        update_data = {
            "status": status,
            "validated_by": validator_id,
            "validated_at": datetime.utcnow(),
        }
        
        # Add comment if provided
        if comment:
            update_data["validator_comment"] = comment
        
        # Update the incident with the new status and validator information
        result = await collection.update_one(
            {"_id": object_id},
            {"$set": update_data}
        )
        
        return result.modified_count > 0
    except Exception as e:
        logger.error(f"Failed to update incident status: {e}")
        return False


async def store_image(upload_file) -> Dict[str, Any]:
    """
    Store an uploaded image using Cloudinary and process it with object detection.
    Returns a dictionary with:
    - image_url: The URL of the original uploaded image
    - annotated_image_url: The URL of the image with object detection boxes (if available)
    - detection_results: Object detection results (if available)
    
    If upload fails, returns None
    """
    if upload_file is None:
        return None
    
    temp_path = None
    try:
        logger.info(f"Starting image upload to Cloudinary for file: {upload_file.filename}")
        
        # Read the file content
        contents = await upload_file.read()
        logger.info(f"Read {len(contents)} bytes from uploaded file")
        
        # Create a temporary file to use with Cloudinary
        with tempfile.NamedTemporaryFile(delete=False, suffix=Path(upload_file.filename).suffix) as temp_file:
            temp_path = temp_file.name
            temp_file.write(contents)
            logger.info(f"Wrote content to temporary file: {temp_path}")
        
        # Upload to Cloudinary - ensuring we use the right resource type
        logger.info("Starting Cloudinary upload...")
        
        # Add resource_type=auto to handle different file types correctly
        upload_result = cloudinary.uploader.upload(
            temp_path,
            folder="marine_guard_incidents",
            resource_type="auto"
        )
        
        # Get the Cloudinary URL
        cloudinary_url = upload_result["secure_url"]
        logger.info(f"Cloudinary upload successful. URL: {cloudinary_url}")
        
        # Initialize the result dictionary
        result = {
            "image_url": cloudinary_url,
            "annotated_image_url": None,
            "detection_results": None
        }
        
        # Run object detection on the uploaded image
        try:
            logger.info("Running object detection on uploaded image")
            detection_result = await detect_objects_in_image(cloudinary_url)
            
            if detection_result:
                result["detection_results"] = detection_result["detections"]
                result["annotated_image_url"] = detection_result["annotated_image_url"]
                
                if detection_result["detection_count"] > 0:
                    logger.info(f"Object detection successful. Found {detection_result['detection_count']} objects.")
                    # Log the detected classes
                    classes = [f"{d['class']} ({int(d['confidence']*100)}%)" for d in detection_result["detections"]]
                    logger.info(f"Detected objects: {', '.join(classes)}")
                else:
                    logger.info("Object detection completed but no relevant objects found in image")
            else:
                logger.warning("Object detection failed or returned None")
                
                # Since detection failed, we'll use the original image as the annotated one
                # This ensures the frontend still works properly
                result["annotated_image_url"] = cloudinary_url
                result["detection_results"] = []
                
        except Exception as e:
            logger.error(f"Error in object detection: {e}", exc_info=True)
            # Provide fallback values to ensure frontend functionality
            result["annotated_image_url"] = cloudinary_url  # Use original as fallback
            result["detection_results"] = []  # Empty detection results
        
        await upload_file.close()
        return result
    
    except Exception as e:
        logger.error(f"Failed to upload image to Cloudinary: {e}", exc_info=True)
        if upload_file:
            await upload_file.close()
        return None
    finally:
        # Always clean up the temporary file
        if temp_path and os.path.exists(temp_path):
            try:
                os.unlink(temp_path)
                logger.info(f"Deleted temporary file: {temp_path}")
            except Exception as e:
                logger.error(f"Failed to delete temporary file: {e}")
