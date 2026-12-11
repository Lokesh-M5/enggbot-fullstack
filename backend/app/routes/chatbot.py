from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.routes.auth import get_current_account
from app.services.gemini_service import generate_response

router = APIRouter(prefix="/chatbot", tags=["Chatbot"])


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=10_000)


@router.post("/chat")
def chat(data: ChatRequest, account=Depends(get_current_account)):
    response = generate_response(str(account["id"]), data.message.strip())
    return {"response": response}
