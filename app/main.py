from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.services.groq_service import analyse_incident
from app.services.hindsight_service import (
    recall_incidents,
    remember_incident
)
from app.services.database_service import (
    initialize_database,
    save_incident,
    save_resolution,
    get_all_incidents
)

app = FastAPI(
    title="IncidentMind API",
    description="AI-powered Incident Response Agent using Groq and Hindsight",
    version="1.0.0"
)
initialize_database()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)

BASE_DIR = Path(__file__).resolve().parent.parent

app.mount(
    "/static",
    StaticFiles(directory=BASE_DIR / "static"),
    name="static"
)

@app.get("/ui")
def frontend():
    return FileResponse(BASE_DIR / "static" / "index.html")

class IncidentRequest(BaseModel):
    error_log: str


class ResolutionRequest(BaseModel):
    incident_id: int
    error_log: str
    diagnosis: str
    resolution: str
    successful: bool


@app.get("/")
def home():
    return {
        "message": "IncidentMind API is running!"
    }

@app.post("/analyse")
def analyse(request: IncidentRequest):

    if not request.error_log.strip():
        raise HTTPException(
            status_code=400,
            detail="Please provide an error log."
        )

    try:
        # Retrieve similar incidents from Hindsight
        memories = recall_incidents(request.error_log)

        # Generate AI diagnosis
        diagnosis = analyse_incident(
            request.error_log,
            memories
        )

        # Save incident in SQLite
        incident_id = save_incident(
            request.error_log,
            diagnosis
        )

        return {
            "incident_id": incident_id,
            "error_log": request.error_log,
            "previous_memories": memories,
            "diagnosis": diagnosis
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


@app.post("/resolve")
def resolve(request: ResolutionRequest):

    try:
        # Save resolution in Hindsight memory
        result = remember_incident(
            request.error_log,
            request.diagnosis,
            request.resolution,
            request.successful
        )

        # Update the existing SQLite incident
        save_resolution(
            request.incident_id,
            request.resolution,
            request.successful
        )

        return {
            "incident_id": request.incident_id,
            "message": result
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

@app.get("/incidents")
def get_incidents():

    try:
        incidents = get_all_incidents()

        return {
            "total_incidents": len(incidents),
            "incidents": incidents
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )