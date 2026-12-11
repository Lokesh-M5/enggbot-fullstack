import os
import warnings

warnings.filterwarnings("ignore", category=FutureWarning)

import google.generativeai as genai
from dotenv import load_dotenv

from app.services.profile_service import get_profile, update_profile
from app.services.recommendation_engine import analyze_profile
from app.services.memory_service import get_history, save_message
from app.services.roadmap_generator import generate_roadmap
from app.services.skill_extractor import extract_information
from app.services.vector_store import search_memory

load_dotenv()
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
model = genai.GenerativeModel("models/gemini-3.5-flash-lite")


def _offline_chat_response(user_message, api_key_invalid=False):
    message = (user_message or "").lower()
    if any(term in message for term in ("interview", "behavioral", "hr round")):
        guidance = (
            "Prepare a short introduction, then practice role specific questions. "
            "For experience questions, use Situation, Task, Action, Result and explain your own contribution."
        )
    elif any(term in message for term in ("resume", " ats", "cv", "application")):
        guidance = (
            "Tailor the resume to the job description, use clear Skills, Experience, Education, and Projects headings, "
            "and support each important skill with a concrete result or project example."
        )
    elif any(term in message for term in ("job", "internship", "placement", "career")):
        guidance = (
            "Choose a target role, compare its requirements with your current skills, and build one focused project "
            "that demonstrates the largest gap. Keep applications tailored to each role."
        )
    elif any(term in message for term in ("skill", "learn", "roadmap", "study")):
        guidance = (
            "Pick one skill from your target job description, learn the fundamentals, build a small project with it, "
            "and write down what you would improve next. This gives you practice and an interview example."
        )
    else:
        guidance = (
            "Break the question into the goal, the key concepts involved, and one practical example. "
            "Share your target role or a specific topic for more focused guidance."
        )
    key_configured = bool(os.getenv("GEMINI_API_KEY", "").strip())
    if not key_configured:
        reason = "Gemini is not configured. Add GEMINI_API_KEY to the enggbot-api service environment in Render. "
    elif api_key_invalid:
        reason = "Gemini rejected GEMINI_API_KEY. Replace it with a valid key in the enggbot-api service environment in Render. "
    else:
        reason = "Gemini AI is temporarily unavailable. "
    return reason + "Here is practical guidance while the AI connection is fixed: " + guidance


def generate_response(user_id, user_message):
    history = get_history(user_id)
    history_text = "\n".join(f"{msg['role']}: {msg['content']}" for msg in history[-12:])

    extracted_data = extract_information(user_message)
    update_profile(user_id, extracted_data)

    try:
        memory_results = search_memory(user_message)
    except Exception as exc:
        print("Chat memory lookup failed:", str(exc))
        memory_results = []

    profile = get_profile(user_id)
    analysis = analyze_profile(profile)
    target_role = analysis.get("target_role") if analysis else None
    roadmap = generate_roadmap(target_role) if target_role else {"role": None, "roadmap": []}

    prompt = f"""
You are EnggBot, an AI career mentor for engineering students.
Use retrieved memory when it is relevant. Give accurate, concise, practical guidance.

Retrieved context: {memory_results}
User profile: {profile}
Career analysis: {analysis}
Roadmap: {roadmap}
Recent conversation:
{history_text}

User question: {user_message}
"""

    try:
        response = model.generate_content(prompt)
        ai_text = getattr(response, "text", None)
        if not ai_text:
            ai_text = _offline_chat_response(user_message)
    except Exception as exc:
        print("Gemini Error:", str(exc))
        invalid_key = "API_KEY_INVALID" in str(exc) or "API key not valid" in str(exc)
        ai_text = _offline_chat_response(user_message, api_key_invalid=invalid_key)

    save_message(user_id, "user", user_message)
    save_message(user_id, "assistant", ai_text)
    return ai_text


def generate_simple_response(prompt):
    try:
        response = model.generate_content(prompt)
        return getattr(response, "text", None) or "No response generated."
    except Exception as exc:
        print("Gemini Error:", str(exc))
        return "Gemini AI is unavailable. Check GEMINI_API_KEY in the backend .env file."



