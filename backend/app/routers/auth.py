from fastapi import APIRouter, Depends, HTTPException, status

from ..core_security import create_access_token, get_password_hash, verify_password
from ..schemas import TokenResponse, UserCreate, UserInDB, UserLogin
from ..services.users import create_user, get_user_by_email, serialize_user
from ..dependencies import get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/signup", response_model=TokenResponse)
async def signup(payload: UserCreate):
    try:
        existing_user = await get_user_by_email(payload.email)
        if existing_user:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

        user_doc = await create_user(
            {
                "email": payload.email,
                "display_name": payload.display_name,
                "organization": payload.organization,
                "role": payload.role,
                "password_hash": get_password_hash(payload.password),
            }
        )

        user_data = serialize_user(user_doc)
        token = create_access_token(user_data["id"])

        return TokenResponse(access_token=token, user=UserInDB.model_validate(user_data))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, 
            detail="Database service temporarily unavailable"
        )


@router.post("/login", response_model=TokenResponse)
async def login(payload: UserLogin):
    try:
        user_doc = await get_user_by_email(payload.email)
        if not user_doc or not verify_password(payload.password, user_doc.get("password_hash", "")):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password")

        user_data = serialize_user(user_doc)
        token = create_access_token(user_data["id"])

        return TokenResponse(access_token=token, user=UserInDB.model_validate(user_data))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, 
            detail="Database service temporarily unavailable"
        )


@router.get("/me", response_model=UserInDB)
async def get_me(current_user: dict = Depends(get_current_user)):
    try:
        return UserInDB.model_validate(current_user)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, 
            detail="Database service temporarily unavailable"
        )
