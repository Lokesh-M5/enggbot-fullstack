from fastapi import APIRouter, UploadFile, File

import os

from app.services.pdf_service import (
    extract_text_from_pdf
)

from app.services.chunker import (
    chunk_text
)

from app.services.vector_store import (
    store_memory
)

from app.services.skill_extractor import (
    extract_information
)

from app.services.role_predictor import (
    predict_role
)

from app.services.skill_gap_engine import (
    analyze_skill_gap
)

from app.services.roadmap_generator import (
    generate_roadmap
)

router = APIRouter()

UPLOAD_DIR = "uploads"

os.makedirs(
    UPLOAD_DIR,
    exist_ok=True
)


@router.post("/upload")
async def upload_pdf(
    file: UploadFile = File(...)
):

    file_path = os.path.join(
        UPLOAD_DIR,
        file.filename
    )

    with open(file_path, "wb") as f:

        content = await file.read()

        f.write(content)

    # Extract PDF text
    extracted_text = extract_text_from_pdf(
        file_path
    )

    from app.services.resume_review_service import (
    review_resume
    )

    review = review_resume(
        extracted_text
    )

    # Save chunks to vector DB
    chunks = chunk_text(
        extracted_text
    )

    for chunk in chunks:

        store_memory(chunk)

    # Extract skills and roles
    info = extract_information(
        extracted_text
    )

    skills = info["skills"]

    # Predict best role
    predicted_role = predict_role(
        skills
    )

    # Skill gap analysis
    gap_result = analyze_skill_gap(
        skills,
        predicted_role
    )

    # Learning roadmap
    roadmap = generate_roadmap(
        predicted_role
    )

    return {

    "message":
    "Resume analyzed successfully",

    "resume_text":
    extracted_text,

    "predicted_role":
    predicted_role,

    "skills_found":
    skills,

    "readiness_score":
    gap_result["readiness_score"],

    "missing_skills":
    gap_result["missing_skills"],

    "roadmap":
    roadmap["roadmap"],

    "chunks_stored":
    len(chunks),

    "ai_review":
    review
}