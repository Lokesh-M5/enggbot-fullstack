from app.services.gemini_service import (
    generate_simple_response
)


def review_resume(resume_text):

    prompt = f"""
You are a professional ATS Resume Reviewer and Career Coach.

Analyze the following resume and provide:

1. Resume Score (0-100)
2. ATS Score (0-100)
3. Strengths
4. Weaknesses
5. Missing Skills
6. Recommended Projects
7. Recommended Certifications
8. Career Advice
9. Suggested Job Roles

Resume:

{resume_text}

Format the response clearly using headings and bullet points.
"""

    return generate_simple_response(
        prompt
    )