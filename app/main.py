"""FastAPI app for Instagram direct messaging."""

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app.instagram_client import instagram_service

app = FastAPI(
  title="Instagram DM Sender",
  description="Send Instagram direct messages, including message requests to private accounts.",
  version="1.0.0",
)

app.mount("/static", StaticFiles(directory="static"), name="static")


class LoginRequest(BaseModel):
  username: str = Field(..., min_length=1)
  password: str = Field(..., min_length=1)
  verification_code: str | None = None


class SendMessageRequest(BaseModel):
  username: str = Field(..., min_length=1, description="Your logged-in Instagram username")
  target_username: str = Field(..., min_length=1, description="Recipient username (no @)")
  text: str = Field(..., min_length=1, max_length=1000)


class BulkSendRequest(BaseModel):
  username: str = Field(..., min_length=1)
  targets: list[str] = Field(..., min_length=1)
  text: str = Field(..., min_length=1, max_length=1000)
  delay_seconds: float = Field(default=3.0, ge=1.0, le=60.0)


@app.get("/")
async def index():
  return FileResponse("static/index.html")


@app.post("/api/login")
async def login(body: LoginRequest):
  result = instagram_service.login(
    body.username,
    body.password,
    body.verification_code,
  )
  if not result.get("success") and not result.get("challenge_required"):
    raise HTTPException(status_code=400, detail=result)
  return result


@app.post("/api/logout")
async def logout(username: str):
  return instagram_service.logout(username)


@app.get("/api/status")
async def status(username: str):
  return instagram_service.status(username)


@app.post("/api/send")
async def send_message(body: SendMessageRequest):
  result = instagram_service.send_message(
    body.username,
    body.target_username,
    body.text,
  )
  if not result.get("success"):
    raise HTTPException(status_code=400, detail=result)
  return result


@app.post("/api/send-bulk")
async def send_bulk(body: BulkSendRequest):
  targets = [t.strip().lstrip("@") for t in body.targets if t.strip()]
  if not targets:
    raise HTTPException(status_code=400, detail="No valid target usernames provided.")
  return instagram_service.send_bulk(
    body.username,
    targets,
    body.text,
    body.delay_seconds,
  )
