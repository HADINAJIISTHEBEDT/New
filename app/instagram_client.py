"""Instagram client wrapper using instagrapi."""

import json
import os
from pathlib import Path
from typing import Any

from instagrapi import Client
from instagrapi.exceptions import (
    ChallengeRequired,
    DirectMessageRequestsDisabled,
    LoginRequired,
    PleaseWaitFewMinutes,
    UserNotFound,
)

SESSIONS_DIR = Path(os.environ.get("SESSIONS_DIR", "sessions"))


class InstagramService:
  def __init__(self) -> None:
    SESSIONS_DIR.mkdir(parents=True, exist_ok=True)
    self._clients: dict[str, Client] = {}

  def _session_path(self, username: str) -> Path:
    safe = username.lower().strip()
    return SESSIONS_DIR / f"{safe}.json"

  def _get_client(self, username: str) -> Client | None:
    key = username.lower().strip()
    if key in self._clients:
      return self._clients[key]
    path = self._session_path(key)
    if not path.exists():
      return None
    cl = Client()
    cl.load_settings(path)
    try:
      cl.get_timeline_feed()
      self._clients[key] = cl
      return cl
    except LoginRequired:
      return None

  def login(
    self,
    username: str,
    password: str,
    verification_code: str | None = None,
  ) -> dict[str, Any]:
    username = username.strip()
    cl = Client()
    path = self._session_path(username)

    if path.exists():
      cl.load_settings(path)

    try:
      if verification_code:
        cl.login(username, password, verification_code=verification_code)
      else:
        cl.login(username, password)
    except ChallengeRequired as exc:
      return {
        "success": False,
        "challenge_required": True,
        "message": "Instagram requires verification. Check your email/SMS and enter the code.",
        "detail": str(exc),
      }

    cl.dump_settings(path)
    self._clients[username.lower()] = cl

    return {
      "success": True,
      "username": username,
      "message": "Logged in successfully.",
    }

  def logout(self, username: str) -> dict[str, Any]:
    key = username.lower().strip()
    cl = self._clients.pop(key, None)
    if cl:
      try:
        cl.logout()
      except Exception:
        pass
    path = self._session_path(key)
    if path.exists():
      path.unlink()
    return {"success": True, "message": "Logged out."}

  def status(self, username: str) -> dict[str, Any]:
    cl = self._get_client(username)
    if not cl:
      return {"logged_in": False, "username": username}
    return {
      "logged_in": True,
      "username": cl.username,
      "user_id": cl.user_id,
    }

  def send_message(
    self,
    username: str,
    target_username: str,
    text: str,
  ) -> dict[str, Any]:
    cl = self._get_client(username)
    if not cl:
      return {"success": False, "error": "not_logged_in", "message": "Please log in first."}

    target = target_username.strip().lstrip("@")
    if not target:
      return {"success": False, "error": "invalid_target", "message": "Target username is required."}

    if not text.strip():
      return {"success": False, "error": "empty_message", "message": "Message text is required."}

    try:
      user_id = cl.user_id_from_username(target)
    except UserNotFound:
      return {
        "success": False,
        "error": "user_not_found",
        "target": target,
        "message": f"User @{target} was not found.",
      }

    try:
      msg = cl.direct_send(text, user_ids=[user_id])
      return {
        "success": True,
        "target": target,
        "target_user_id": user_id,
        "message_id": msg.id,
        "delivery": "sent",
        "note": (
          "Message sent. If they don't follow you or have a private account, "
          "it usually lands in their Message Requests folder until they accept."
        ),
      }
    except DirectMessageRequestsDisabled:
      return {
        "success": False,
        "error": "requests_disabled",
        "target": target,
        "target_user_id": user_id,
        "message": (
          f"@{target} does not accept message requests from people they don't follow. "
          "Instagram blocks this — it cannot be bypassed."
        ),
      }
    except PleaseWaitFewMinutes as exc:
      return {
        "success": False,
        "error": "rate_limited",
        "target": target,
        "message": "Instagram rate limit hit. Wait a few minutes and try again.",
        "detail": str(exc),
      }
    except Exception as exc:
      return {
        "success": False,
        "error": "send_failed",
        "target": target,
        "message": str(exc),
      }

  def send_bulk(
    self,
    username: str,
    targets: list[str],
    text: str,
    delay_seconds: float = 3.0,
  ) -> dict[str, Any]:
    import time

    results = []
    for i, target in enumerate(targets):
      if i > 0 and delay_seconds > 0:
        time.sleep(delay_seconds)
      results.append(self.send_message(username, target, text))

    success_count = sum(1 for r in results if r.get("success"))
    return {
      "total": len(results),
      "success_count": success_count,
      "failed_count": len(results) - success_count,
      "results": results,
    }


instagram_service = InstagramService()
