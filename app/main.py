"""FastAPI app for Instagram viewer analytics."""

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app.instagram_client import instagram_service

app = FastAPI(
  title="Instagram Viewer Analytics",
  description="See who viewed your stories and aggregate metrics for posts and profile.",
  version="1.0.0",
)

app.mount("/static", StaticFiles(directory="static"), name="static")


class LoginRequest(BaseModel):
  username: str = Field(..., min_length=1)
  password: str = Field(..., min_length=1)
  verification_code: str | None = None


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


@app.get("/api/stories")
async def stories(username: str, include_archived: bool = True):
  result = instagram_service.get_stories(username, include_archived)
  if not result.get("success"):
    raise HTTPException(status_code=400, detail=result)
  return result


@app.get("/api/stories/{story_pk}/viewers")
async def story_viewers(username: str, story_pk: str):
  result = instagram_service.get_story_viewers(username, story_pk)
  if not result.get("success"):
    raise HTTPException(status_code=400, detail=result)
  return result


@app.get("/api/posts")
async def posts(username: str, amount: int = 30):
  result = instagram_service.get_posts(username, amount)
  if not result.get("success"):
    raise HTTPException(status_code=400, detail=result)
  return result


@app.get("/api/posts/{media_pk}/likers")
async def post_likers(username: str, media_pk: str, amount: int = 50):
  result = instagram_service.get_post_likers(username, media_pk, amount)
  if not result.get("success"):
    raise HTTPException(status_code=400, detail=result)
  return result


@app.get("/api/posts/{media_pk}/insights")
async def post_insights(username: str, media_pk: str):
  result = instagram_service.get_post_insights(username, media_pk)
  if not result.get("success"):
    raise HTTPException(status_code=400, detail=result)
  return result


@app.get("/api/account/insights")
async def account_insights(username: str):
  result = instagram_service.get_account_insights(username)
  if not result.get("success"):
    raise HTTPException(status_code=400, detail=result)
  return result
