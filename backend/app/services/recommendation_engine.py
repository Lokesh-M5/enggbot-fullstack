from app.services.role_data import ROLE_DATA


def analyze_profile(profile):
    """
    Analyze a user's profile against the selected career role.
    Returns None if no valid role is available.
    """

    # ----------------------------
    # Get user profile data
    # ----------------------------
    target_roles = profile.get("target_roles", [])
    user_skills = profile.get("skills", [])
    weaknesses = profile.get("weaknesses", [])

    # No role selected
    if not target_roles:
        print("No target role found in profile.")
        return None

    target_role = target_roles[0]

    # Fetch role information
    role_info = ROLE_DATA.get(target_role)

    if role_info is None:
        print(f"Role '{target_role}' not found in ROLE_DATA.")
        return None

    required_skills = role_info.get("skills", [])

    # Prevent division by zero
    if not required_skills:
        print(f"No required skills defined for role '{target_role}'.")

        return {
            "target_role": target_role,
            "matched_skills": [],
            "missing_skills": [],
            "readiness_score": 0,
            "salary_range": role_info.get("salary_range"),
            "demand": role_info.get("demand"),
            "competition": role_info.get("competition"),
            "weaknesses": weaknesses,
            "roadmap": [],
        }

    # ----------------------------
    # Case-insensitive comparison
    # ----------------------------
    user_skill_set = {skill.lower().strip() for skill in user_skills}

    matched_skills = []
    missing_skills = []

    for skill in required_skills:
        if skill.lower().strip() in user_skill_set:
            matched_skills.append(skill)
        else:
            missing_skills.append(skill)

    # ----------------------------
    # Readiness Score
    # ----------------------------
    readiness_score = round(
        (len(matched_skills) / len(required_skills)) * 100
    )

    # ----------------------------
    # Learning Roadmap
    # ----------------------------
    roadmap = [
        {"step": f"Learn {skill}"}
        for skill in missing_skills
    ]

    # ----------------------------
    # Final Result
    # ----------------------------
    return {
        "target_role": target_role,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "readiness_score": readiness_score,
        "salary_range": role_info.get("salary_range"),
        "demand": role_info.get("demand"),
        "competition": role_info.get("competition"),
        "weaknesses": weaknesses,
        "roadmap": roadmap,
    }