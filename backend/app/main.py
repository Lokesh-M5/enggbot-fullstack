from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

from app.routes import ats, auth, career, chatbot, interview, jobs, market, pdf, roadmap, resume, skill_gap, vector
from app.routes.auth import get_current_account

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in os.getenv("CORS_ORIGINS", "*").split(",") if origin.strip()],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(chatbot.router)


def include_protected(router, **options):
    app.include_router(router, dependencies=[Depends(get_current_account)], **options)


include_protected(resume.router, prefix="/resume", tags=["Resume"])
include_protected(interview.router, prefix="/interview", tags=["Interview"])
include_protected(market.router, prefix="/market", tags=["Market"])
include_protected(vector.router, prefix="/vector", tags=["Vector Memory"])
include_protected(pdf.router, prefix="/pdf", tags=["PDF Upload"])
include_protected(ats.router, prefix="/ats", tags=["ATS Analyzer"])
include_protected(roadmap.router, prefix="/roadmap", tags=["Roadmap"])
include_protected(skill_gap.router, prefix="/skill-gap", tags=["Skill Gap"])
include_protected(career.router, prefix="/career", tags=["Career Analyzer"])
include_protected(jobs.router, prefix="/jobs", tags=["Jobs"])


@app.get("/")
def home():
    return {"message": "EnggBot Backend Running"}
