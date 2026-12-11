student_profiles = {}

def update_profile(user_id, extracted_data):

    if user_id not in student_profiles:

        student_profiles[user_id] = {
            "skills": [],
            "interests": [],
            "weaknesses": [],
            "target_roles": []
        }

    profile = student_profiles[user_id]

    for key, values in extracted_data.items():

        if key in profile:

            for value in values:

                if value not in profile[key]:

                    profile[key].append(value)

def get_profile(user_id):

    return student_profiles.get(user_id, {})