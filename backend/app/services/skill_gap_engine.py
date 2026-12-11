from app.data.role_data import ROLE_SKILLS


def analyze_skill_gap(user_skills, target_role):

    required_skills = ROLE_SKILLS.get(
        target_role,
        []
    )

    user_skills = [
        skill.lower()
        for skill in user_skills
    ]

    matched = []
    missing = []

    for skill in required_skills:

        if skill.lower() in user_skills:
            matched.append(skill)

        else:
            missing.append(skill)

    readiness = int(
        (len(matched) / max(len(required_skills), 1))
        * 100
    )

    return {
        "target_role": target_role,
        "readiness_score": readiness,
        "matched_skills": matched,
        "missing_skills": missing
    }