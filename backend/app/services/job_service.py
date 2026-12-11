import os
import requests
from fastapi import HTTPException

JSEARCH_URL = "https://jsearch.p.rapidapi.com/search"


def fetch_jobs(role, location):
    api_key = os.getenv("RAPID_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Job search is not configured yet. Add RAPID_API_KEY to the enggbot-api service environment in Render.",
        )

    try:
        response = requests.get(
            JSEARCH_URL,
            headers={
                "X-RapidAPI-Key": api_key,
                "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
            },
            params={"query": f"{role} in {location}", "page": 1, "num_pages": 1},
            timeout=20,
        )
    except requests.RequestException as exc:
        raise HTTPException(
            status_code=502,
            detail="The job search provider could not be reached. Please try again shortly.",
        ) from exc

    if response.status_code in (401, 403):
        raise HTTPException(
            status_code=502,
            detail="RapidAPI rejected RAPID_API_KEY. Check that the key is valid and subscribed to JSearch in the Render API service settings.",
        )
    if not response.ok:
        raise HTTPException(
            status_code=502,
            detail=f"The job search provider returned an error ({response.status_code}). Please try again later.",
        )

    try:
        payload = response.json()
    except ValueError as exc:
        raise HTTPException(
            status_code=502,
            detail="The job search provider returned an unreadable response. Please try again later.",
        ) from exc

    if not isinstance(payload, dict) or payload.get("status") == "ERROR":
        raise HTTPException(
            status_code=502,
            detail="The job search provider rejected this request. Check the RapidAPI JSearch subscription and try again.",
        )
    return payload
