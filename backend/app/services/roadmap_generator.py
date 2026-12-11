ROADMAPS = {

    "AI/ML Engineer": [

        "Python Fundamentals",

        "Statistics",

        "Machine Learning",

        "Deep Learning",

        "Projects",

        "Deployment",

        "MLOps"
    ],

    "Frontend Developer": [

        "HTML",

        "CSS",

        "JavaScript",

        "React",

        "Redux",

        "Projects",

        "Deployment"
    ]
}


def generate_roadmap(role):

    return {

        "role": role,

        "roadmap":

        ROADMAPS.get(
            role,
            []
        )
    }