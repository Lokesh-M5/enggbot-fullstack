from io import BytesIO

from fastapi import APIRouter, File, HTTPException, UploadFile
from pydantic import BaseModel, Field
from pypdf import PdfReader

from app.services.ats_analyzer import ats_check

router = APIRouter()
MAX_PDF_BYTES = 10 * 1024 * 1024


class ATSRequest(BaseModel):
    resume_text: str = Field(min_length=20)
    job_description: str = Field(default="", max_length=30_000)


@router.post("/upload")
async def extract_resume(file: UploadFile = File(...)):
    filename = (file.filename or "").lower()
    if not filename.endswith(".pdf"):
        raise HTTPException(status_code=415, detail="Upload a PDF resume.")

    content = await file.read(MAX_PDF_BYTES + 1)
    if len(content) > MAX_PDF_BYTES:
        raise HTTPException(status_code=413, detail="The PDF must be 10 MB or smaller.")

    try:
        reader = PdfReader(BytesIO(content))
        resume_text = "\n".join(page.extract_text() or "" for page in reader.pages).strip()
    except Exception as exc:
        raise HTTPException(status_code=422, detail="The PDF could not be read. Please try another file.") from exc

    if len(resume_text) < 20:
        raise HTTPException(
            status_code=422,
            detail="No readable text was found. This scanner needs a text based PDF, not a scanned image.",
        )

    return {"resume_text": resume_text}


@router.post("/check")
def check_resume(request: ATSRequest):
    return ats_check(request.resume_text, request.job_description)
