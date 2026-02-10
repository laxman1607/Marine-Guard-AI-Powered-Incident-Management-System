"""
Policy management service for marine pollution policies
"""
from datetime import datetime
from typing import Dict, List, Optional, Any
from bson import ObjectId
import logging

from ..database import get_collection

logger = logging.getLogger(__name__)

POLICIES_COLLECTION = "policies"


async def create_policy(policy_data: Dict[str, Any], user_id: str) -> Dict[str, Any]:
    """
    Create a new policy document
    
    Args:
        policy_data: Dictionary containing policy information
        user_id: ID of the user creating the policy
    
    Returns:
        The created policy document
    """
    try:
        collection = get_collection(POLICIES_COLLECTION)
        
        # Prepare the policy document
        document = {
            **policy_data,
            "created_by": user_id,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        }
        
        # Insert the document
        result = await collection.insert_one(document)
        document["_id"] = result.inserted_id
        
        return document
    except Exception as e:
        logger.error(f"Failed to create policy: {e}")
        raise


async def get_all_policies(
    skip: int = 0,
    limit: int = 100,
    category: Optional[str] = None,
    status: Optional[str] = None,
    impact_level: Optional[str] = None
) -> List[Dict[str, Any]]:
    """
    Retrieve all policies with optional filtering
    
    Args:
        skip: Number of documents to skip
        limit: Maximum number of documents to return
        category: Filter by category
        status: Filter by status
        impact_level: Filter by impact level
    
    Returns:
        List of policy documents
    """
    try:
        collection = get_collection(POLICIES_COLLECTION)
        
        # Build filter query
        query = {}
        if category:
            query["category"] = category
        if status:
            query["status"] = status
        if impact_level:
            query["impact_level"] = impact_level
        
        # Execute query with pagination
        cursor = collection.find(query).sort("created_at", -1).skip(skip).limit(limit)
        policies = await cursor.to_list(length=limit)
        
        return policies
    except Exception as e:
        logger.error(f"Failed to retrieve policies: {e}")
        return []


async def get_policy_by_id(policy_id: str) -> Optional[Dict[str, Any]]:
    """
    Retrieve a single policy by ID
    
    Args:
        policy_id: The ID of the policy to retrieve
    
    Returns:
        The policy document or None if not found
    """
    try:
        collection = get_collection(POLICIES_COLLECTION)
        object_id = ObjectId(policy_id)
        
        policy = await collection.find_one({"_id": object_id})
        return policy
    except Exception as e:
        logger.error(f"Failed to retrieve policy: {e}")
        return None


async def update_policy(
    policy_id: str,
    update_data: Dict[str, Any]
) -> bool:
    """
    Update a policy document
    
    Args:
        policy_id: The ID of the policy to update
        update_data: Dictionary containing fields to update
    
    Returns:
        True if update was successful, False otherwise
    """
    try:
        collection = get_collection(POLICIES_COLLECTION)
        object_id = ObjectId(policy_id)
        
        # Add updated_at timestamp
        update_data["updated_at"] = datetime.utcnow()
        
        # Update the document
        result = await collection.update_one(
            {"_id": object_id},
            {"$set": update_data}
        )
        
        return result.modified_count > 0
    except Exception as e:
        logger.error(f"Failed to update policy: {e}")
        return False


async def delete_policy(policy_id: str) -> bool:
    """
    Delete a policy document
    
    Args:
        policy_id: The ID of the policy to delete
    
    Returns:
        True if deletion was successful, False otherwise
    """
    try:
        collection = get_collection(POLICIES_COLLECTION)
        object_id = ObjectId(policy_id)
        
        result = await collection.delete_one({"_id": object_id})
        return result.deleted_count > 0
    except Exception as e:
        logger.error(f"Failed to delete policy: {e}")
        return False


async def get_policy_statistics() -> Dict[str, Any]:
    """
    Get statistics about policies
    
    Returns:
        Dictionary containing policy statistics
    """
    try:
        collection = get_collection(POLICIES_COLLECTION)
        
        # Get total count
        total = await collection.count_documents({})
        
        # Get counts by status
        status_pipeline = [
            {"$group": {"_id": "$status", "count": {"$sum": 1}}}
        ]
        status_counts = await collection.aggregate(status_pipeline).to_list(length=None)
        
        # Get counts by category
        category_pipeline = [
            {"$group": {"_id": "$category", "count": {"$sum": 1}}}
        ]
        category_counts = await collection.aggregate(category_pipeline).to_list(length=None)
        
        # Get counts by impact level
        impact_pipeline = [
            {"$group": {"_id": "$impact_level", "count": {"$sum": 1}}}
        ]
        impact_counts = await collection.aggregate(impact_pipeline).to_list(length=None)
        
        # Get average compliance rate
        compliance_pipeline = [
            {"$group": {"_id": None, "avg_compliance": {"$avg": "$compliance_rate"}}}
        ]
        compliance_result = await collection.aggregate(compliance_pipeline).to_list(length=None)
        avg_compliance = compliance_result[0]["avg_compliance"] if compliance_result else 0
        
        return {
            "total_policies": total,
            "by_status": {item["_id"]: item["count"] for item in status_counts if item["_id"]},
            "by_category": {item["_id"]: item["count"] for item in category_counts if item["_id"]},
            "by_impact_level": {item["_id"]: item["count"] for item in impact_counts if item["_id"]},
            "average_compliance": round(avg_compliance, 2) if avg_compliance else 0
        }
    except Exception as e:
        logger.error(f"Failed to get policy statistics: {e}")
        return {
            "total_policies": 0,
            "by_status": {},
            "by_category": {},
            "by_impact_level": {},
            "average_compliance": 0
        }


async def get_policies_by_user(user_id: str) -> List[Dict[str, Any]]:
    """
    Get all policies created by a specific user
    
    Args:
        user_id: ID of the user
    
    Returns:
        List of policy documents
    """
    try:
        collection = get_collection(POLICIES_COLLECTION)
        
        cursor = collection.find({"created_by": user_id}).sort("created_at", -1)
        policies = await cursor.to_list(length=None)
        
        return policies
    except Exception as e:
        logger.error(f"Failed to retrieve user policies: {e}")
        return []
