import json
import re
import uuid

from app.services.gemini_service import model

_sessions = {}


def _as_list(value):
    if isinstance(value, str):
        value = re.split(r"[,\n]", value)
    return list(dict.fromkeys(item.strip() for item in value if item and item.strip()))


def _ask_model(prompt):
    try:
        response = model.generate_content(prompt)
        return getattr(response, "text", None)
    except Exception as exc:
        print("Mock interview Gemini Error:", str(exc))
        return None


def _fallback_question(session, index):
    skills = session["skills"]
    skill = skills[index % len(skills)] if skills else session["role_title"]
    if index == 0:
        return f"{session['candidate_name']}, tell me about a project or experience that best prepares you for the {session['role_title']} role. What was your contribution and what was the result?"
    if index == 1:
        return f"How have you used {skill} to solve a practical problem? Explain your approach and the tradeoffs you considered."
    return f"For this {session['role_title']} position, how would you approach a real task involving {skill}? Walk me through your first steps, how you would validate the result, and what you would do if it failed."


def _make_question(session):
    index = len(session["answers"])
    prompt = f"""Act as a thoughtful technical interviewer. Ask exactly one concise, open-ended interview question for this candidate.
Candidate: {session['candidate_name']}
Role: {session['role_title']}
Required skills: {', '.join(session['skills'])}
Job description: {session['role_description']}
Questions already asked: {session['questions']}
Do not include a greeting, explanation, numbering, or answer."""
    question = _ask_model(prompt)
    if question:
        question = question.strip().strip('"')
        question = re.sub(r"^\s*(?:question\s*\d*[:.)-]?|\d+[.)])\s*", "", question, flags=re.I)
        if question:
            return question
    return _fallback_question(session, index)


def start_interview(candidate_name, role_title, role_description, skills, question_count=5):
    skills = _as_list(skills)
    session = {
        "candidate_name": candidate_name.strip(),
        "role_title": role_title.strip(),
        "role_description": role_description.strip(),
        "skills": skills,
        "question_count": question_count,
        "questions": [],
        "answers": [],
    }
    session_id = uuid.uuid4().hex
    session["session_id"] = session_id
    question = _make_question(session)
    session["questions"].append(question)
    _sessions[session_id] = session
    return {
        "session_id": session_id,
        "question": question,
        "question_number": 1,
        "question_count": question_count,
        "ai_available": question != _fallback_question(session, 0),
    }


def _normalize_evaluation(value):
    score = max(0, min(100, int(value.get("score", 0))))
    strengths = value.get("strengths", [])
    improvements = value.get("improvements", [])
    if isinstance(strengths, str):
        strengths = [strengths]
    if isinstance(improvements, str):
        improvements = [improvements]
    return {"score": score, "strengths": strengths, "improvements": improvements}


def _evaluate_with_ai(session, question, answer):
    prompt = f"""Evaluate this mock interview answer against the role and job description. Score how well the answer addresses the question, uses relevant evidence, and communicates a clear approach. Be constructive and specific. Return only valid JSON with keys: score (integer 0-100), strengths (array of short strings), improvements (array of short strings).
Role: {session['role_title']}
Required skills: {', '.join(session['skills'])}
Job description: {session['role_description']}
Question: {question}
Candidate answer: {answer}"""
    raw = _ask_model(prompt)
    if not raw:
        return None
    try:
        match = re.search(r"\{.*\}", raw, re.S)
        if not match:
            return None
        return _normalize_evaluation(json.loads(match.group(0)))
    except (ValueError, TypeError, json.JSONDecodeError):
        return None


def _fallback_evaluation(session, answer):
    words = re.findall(r"\b\w+\b", answer)
    lower_answer = answer.lower()
    matched_skills = [skill for skill in session["skills"] if skill.lower() in lower_answer]
    has_example = any(term in lower_answer for term in ("for example", "project", "built", "developed", "implemented", "result"))
    has_reasoning = any(term in lower_answer for term in ("because", "approach", "tradeoff", "validate", "measure"))
    score = min(100, 25 + min(30, len(words) // 4) + min(25, 12 * len(matched_skills)) + (12 if has_example else 0) + (8 if has_reasoning else 0))
    strengths = []
    improvements = []
    if matched_skills:
        strengths.append("Connected the answer to " + ", ".join(matched_skills) + ".")
    if has_example:
        strengths.append("Included a project or outcome example.")
    if not has_example:
        improvements.append("Add a specific project or work example and explain your personal contribution.")
    if not has_reasoning:
        improvements.append("Explain why you chose your approach and how you checked the result.")
    if len(words) < 25:
        improvements.append("Give a little more detail so the interviewer can assess your reasoning.")
    if not strengths:
        strengths.append("You addressed the question and have a starting point to build on.")
    return {"score": score, "strengths": strengths, "improvements": improvements}


def submit_answer(session_id, answer):
    session = _sessions.get(session_id)
    if session is None:
        return None
    if len(session["answers"]) >= session["question_count"]:
        return {"error": "This interview is already complete."}

    question = session["questions"][-1]
    ai_evaluation = _evaluate_with_ai(session, question, answer)
    ai_available = ai_evaluation is not None
    evaluation = ai_evaluation or _fallback_evaluation(session, answer)
    session["answers"].append({"question": question, "answer": answer, **evaluation})

    completed = len(session["answers"]) >= session["question_count"]
    response = {
        "evaluation": evaluation,
        "ai_available": ai_available,
        "completed": completed,
        "question_number": len(session["answers"]),
        "question_count": session["question_count"],
    }
    if completed:
        response["summary"] = {
            "average_score": round(sum(item["score"] for item in session["answers"]) / len(session["answers"])),
            "strengths": list(dict.fromkeys(point for item in session["answers"] for point in item["strengths"]))[:5],
            "improvements": list(dict.fromkeys(point for item in session["answers"] for point in item["improvements"]))[:5],
        }
    else:
        next_question = _make_question(session)
        session["questions"].append(next_question)
        response["next_question"] = next_question
    return response


