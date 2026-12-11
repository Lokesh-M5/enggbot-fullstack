import re
from collections import Counter

from app.services.skill_extractor import KNOWN_SKILLS

STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "can", "candidate",
    "experience", "for", "from", "have", "in", "including", "is", "it", "job",
    "of", "on", "or", "our", "role", "the", "their", "to", "we", "will", "with",
    "you", "your", "years", "work", "working", "ability", "strong", "preferred",
    "required", "requirements", "responsibilities", "skills", "team", "using",
}

SECTION_PATTERNS = {
    "skills": r"\bskills?\b|\btechnologies\b",
    "experience": r"\bexperience\b|\bemployment\b|\bwork history\b",
    "education": r"\beducation\b|\bacademic\b|\bdegree\b",
    "projects": r"\bprojects?\b|\bportfolio\b",
}


def _normalize(text):
    normalized = re.sub(r"[^a-z0-9+#.]+", " ", (text or "").lower())
    normalized = re.sub(r"\.(?![a-z0-9])|(?<![a-z0-9])\.", " ", normalized)
    return re.sub(r"\s+", " ", normalized).strip()

def _contains_phrase(text, phrase):
    normalized_text = f" {_normalize(text)} "
    normalized_phrase = f" {_normalize(phrase)} "
    return normalized_phrase in normalized_text


def _keywords_from_description(description):
    words = re.findall(r"[a-z][a-z0-9+#.]{1,}", (description or "").lower())
    counts = Counter(word.rstrip(".") for word in words if word not in STOP_WORDS)
    return [word for word, _ in counts.most_common(20)]


def ats_check(resume_text, job_description=""):
    resume_text = resume_text or ""
    job_description = job_description or ""
    word_count = len(re.findall(r"\b\w+\b", resume_text))

    sections = [
        section for section, pattern in SECTION_PATTERNS.items()
        if re.search(pattern, resume_text, re.IGNORECASE)
    ]
    section_score = round(10 * len(sections) / len(SECTION_PATTERNS))
    length_score = 10 if 200 <= word_count <= 1200 else 6 if 100 <= word_count < 200 else 3 if 50 <= word_count < 100 else 0

    if job_description.strip():
        required_skills = [
            skill for skill in KNOWN_SKILLS
            if _contains_phrase(job_description, skill)
        ]
        matched_skills = [
            skill for skill in required_skills
            if _contains_phrase(resume_text, skill)
        ]
        missing_skills = [
            skill for skill in required_skills
            if skill not in matched_skills
        ]

        required_keywords = _keywords_from_description(job_description)
        matched_keywords = [
            keyword for keyword in required_keywords
            if _contains_phrase(resume_text, keyword)
        ]
        missing_keywords = [
            keyword for keyword in required_keywords
            if keyword not in matched_keywords
        ]

        keyword_coverage = len(matched_keywords) / max(len(required_keywords), 1)
        if required_skills:
            skill_coverage = len(matched_skills) / len(required_skills)
            score = round(45 * skill_coverage + 35 * keyword_coverage + section_score + length_score)
        else:
            score = round(80 * keyword_coverage + section_score + length_score)
    else:
        required_skills = []
        matched_skills = [skill for skill in KNOWN_SKILLS if _contains_phrase(resume_text, skill)]
        missing_skills = []
        required_keywords = []
        matched_keywords = []
        missing_keywords = []
        score = min(70, 20 + 10 * len(sections) + min(20, len(matched_skills) * 3) + length_score)

    feedback = []
    if missing_skills:
        feedback.append("Add evidence for these role skills: " + ", ".join(missing_skills[:8]) + ".")
    if missing_keywords:
        feedback.append("Consider including relevant job-description terms where they accurately describe your experience: " + ", ".join(missing_keywords[:10]) + ".")
    if len(sections) < 4:
        feedback.append("Use clear Skills, Experience, Education, and Projects sections so screening systems can identify your background.")
    if word_count < 100:
        feedback.append("The extracted resume text is very short. Check that the PDF contains selectable text and enough detail.")
    if not feedback:
        feedback.append("Your resume covers the detected role requirements. Keep every listed skill supported by specific work or project examples.")

    return {
        "ats_score": max(0, min(100, score)),
        "feedback": feedback,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "matched_keywords": matched_keywords,
        "missing_keywords": missing_keywords,
        "sections_found": sections,
        "word_count": word_count,
    }

