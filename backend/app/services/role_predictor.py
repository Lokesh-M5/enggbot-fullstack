from app.data.role_data import ROLE_SKILLS


def predict_role(skills):

    best_role = None

    best_score = -1

    for role, required_skills in ROLE_SKILLS.items():

        score = len(

            set(skills)

            &

            set(
                skill.lower()
                for skill in required_skills
            )

        )

        if score > best_score:

            best_score = score

            best_role = role

    return best_role