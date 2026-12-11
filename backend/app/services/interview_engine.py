from app.services.gemini_service import model

QUESTIONS = {

    "Python": [
        "What is a Python decorator?",
        "Explain list comprehension in Python.",
        "Difference between list and tuple?"
    ],

    "React": [
        "What is virtual DOM?",
        "Difference between state and props?",
        "Explain React hooks."
    ],

    "Machine Learning": [
        "What is overfitting?",
        "Difference between supervised and unsupervised learning?",
        "Explain bias vs variance."
    ]

}

def get_questions(skill):

    return QUESTIONS.get(skill, [
        "Tell me about yourself."
    ])

def evaluate_answer(answer):

    prompt = f"""

    You are a technical interviewer.

    Evaluate this candidate answer.

    Candidate Answer:
    {answer}

    Give:
    - score out of 100
    - strengths
    - weaknesses
    - improvement suggestions

    Keep response concise.

    """

    try:

        response = model.generate_content(
            prompt
        )

        return {
            "evaluation": response.text
        }

    except Exception as e:

        return {
            "error": str(e)
        }