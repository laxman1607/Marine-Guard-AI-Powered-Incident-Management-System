"""
Policy management API routes
"""
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status, Query, Body

from ..dependencies import get_current_user
from ..schemas import PolicyCreate, PolicyUpdate, PolicyInDB, PolicyResponse, PolicyList
from ..services.policies import (
    create_policy, get_all_policies, get_policy_by_id,
    update_policy, delete_policy, get_policy_statistics, get_policies_by_user
)
from ..database import is_database_available

router = APIRouter(prefix="/policies", tags=["policies"])


@router.post("/", response_model=PolicyResponse, status_code=status.HTTP_201_CREATED)
async def create_new_policy(
    policy: PolicyCreate,
    current_user=Depends(get_current_user),
):
    """Create a new policy (researchers and policy makers only)"""
    if not is_database_available():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable"
        )
    
    # Check authorization
    if current_user.get("role") not in ["researcher", "policy_maker"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only researchers and policy makers can create policies"
        )
    
    try:
        policy_data = policy.dict(exclude_unset=True)
        created_policy = await create_policy(policy_data, current_user["id"])
        
        # Convert ObjectId to string
        created_policy["id"] = str(created_policy.pop("_id"))
        
        return {"policy": created_policy}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create policy: {str(e)}"
        )


@router.get("/", response_model=PolicyList)
async def list_policies(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    category: Optional[str] = None,
    status: Optional[str] = None,
    impact_level: Optional[str] = None,
    current_user=Depends(get_current_user),
):
    """Get all policies with optional filters"""
    if not is_database_available():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable"
        )
    
    try:
        policies = await get_all_policies(
            skip=skip,
            limit=limit,
            category=category,
            status=status,
            impact_level=impact_level
        )
        
        # Convert ObjectId to string
        for policy in policies:
            policy["id"] = str(policy.pop("_id"))
        
        return {"policies": policies, "total": len(policies)}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to list policies: {str(e)}"
        )


@router.get("/statistics")
async def get_statistics(current_user=Depends(get_current_user)):
    """Get policy statistics"""
    if not is_database_available():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable"
        )
    
    try:
        stats = await get_policy_statistics()
        return stats
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get statistics: {str(e)}"
        )


@router.get("/my-policies", response_model=PolicyList)
async def get_my_policies(current_user=Depends(get_current_user)):
    """Get all policies created by current user"""
    if not is_database_available():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable"
        )
    
    try:
        policies = await get_policies_by_user(current_user["id"])
        
        # Convert ObjectId to string
        for policy in policies:
            policy["id"] = str(policy.pop("_id"))
        
        return {"policies": policies, "total": len(policies)}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get user policies: {str(e)}"
        )


@router.get("/{policy_id}", response_model=PolicyResponse)
async def get_policy(
    policy_id: str,
    current_user=Depends(get_current_user),
):
    """Get a specific policy by ID"""
    if not is_database_available():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable"
        )
    
    try:
        policy = await get_policy_by_id(policy_id)
        
        if not policy:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Policy not found"
            )
        
        # Convert ObjectId to string
        policy["id"] = str(policy.pop("_id"))
        
        return {"policy": policy}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get policy: {str(e)}"
        )


@router.put("/{policy_id}", response_model=PolicyResponse)
async def update_existing_policy(
    policy_id: str,
    policy_update: PolicyUpdate,
    current_user=Depends(get_current_user),
):
    """Update a policy (creators, researchers, and policy makers only)"""
    if not is_database_available():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable"
        )
    
    # Check authorization
    if current_user.get("role") not in ["researcher", "policy_maker"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only researchers and policy makers can update policies"
        )
    
    try:
        # Get the existing policy to verify it exists
        existing_policy = await get_policy_by_id(policy_id)
        if not existing_policy:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Policy not found"
            )
        
        # Update the policy
        update_data = policy_update.dict(exclude_unset=True)
        success = await update_policy(policy_id, update_data)
        
        if not success:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to update policy"
            )
        
        # Get updated policy
        updated_policy = await get_policy_by_id(policy_id)
        updated_policy["id"] = str(updated_policy.pop("_id"))
        
        return {"policy": updated_policy}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update policy: {str(e)}"
        )


@router.delete("/{policy_id}")
async def delete_existing_policy(
    policy_id: str,
    current_user=Depends(get_current_user),
):
    """Delete a policy (creators, researchers, and policy makers only)"""
    if not is_database_available():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable"
        )
    
    # Check authorization
    if current_user.get("role") not in ["researcher", "policy_maker"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only researchers and policy makers can delete policies"
        )
    
    try:
        # Verify policy exists
        existing_policy = await get_policy_by_id(policy_id)
        if not existing_policy:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Policy not found"
            )
        
        # Delete the policy
        success = await delete_policy(policy_id)
        
        if not success:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to delete policy"
            )
        
        return {"message": "Policy deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete policy: {str(e)}"
        )
