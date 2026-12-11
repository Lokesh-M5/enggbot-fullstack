from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.interview_engine import evaluate_answer, get_questions
from app.services.mock_interview_service import start_interview, submit_answer

router = APIRouter()


class QuestionRequest(BaseModel):
    skill: str


class AnswerRequest(BaseModel):
    answer: str


class MockInterviewStartRequest(BaseModel):
    candidate_name: str = Field(min_length=1, max_length=100)
    role_title: str = Field(min_length=1, max_length=160)
    role_description: str = Field(min_length=30, max_length=30_000)
    skills: list[str] | str = Field(default_factory=list)
    question_count: int = Field(default=5, ge=3, le=8)


class MockInterviewAnswerRequest(BaseModel):
    answer: str = Field(min_length=1, max_length=10_000)


@router.post("/questions")
def questions(request: QuestionRequest):
    return {"questions": get_questions(request.skill)}


@router.post("/evaluate")
def evaluate(request: AnswerRequest):
    return evaluate_answer(request.answer)


@router.post("/mock/start")
def start_mock_interview(request: MockInterviewStartRequest):
    skills = request.skills
    if isinstance(skills, str):
        skills = [item.strip() for item in skills.split(",") if item.strip()]
    if not skills:
        raise HTTPException(status_code=422, detail="Enter at least one required skill.")
    return start_interview(
        request.candidate_name,
        request.role_title,
        request.role_description,
        skills,
        request.question_count,
    )


@router.post("/mock/{session_id}/answer")
def answer_mock_interview(session_id: str, request: MockInterviewAnswerRequest):
    result = submit_answer(session_id, request.answer.strip())
    if result is None:
        raise HTTPException(status_code=404, detail="Interview session not found. Start a new mock interview.")
    if result.get("error"):
        raise HTTPException(status_code=409, detail=result["error"])
    return result
