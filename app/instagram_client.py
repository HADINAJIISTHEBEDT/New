"""Instagram client for profile/post viewer analytics."""

import os
from pathlib import Path
from typing import Any

from instagrapi import Client
from instagrapi.exceptions import (
    ChallengeRequired,
    LoginRequired,
    PleaseWaitFewMinutes,
    UserError,
)
from instagrapi.types import Media, Story, UserShort, Viewer

SESSIONS_DIR = Path(os.environ.get("SESSIONS_DIR", "sessions"))


def _serialize_user(user: UserShort) -> dict[str, Any]:
  return {
    "pk": str(user.pk),
    "username": user.username,
    "full_name": user.full_name or "",
    "profile_pic_url": str(user.profile_pic_url) if user.profile_pic_url else None,
    "is_private": user.is_private,
    "is_verified": user.is_verified,
  }


def _serialize_viewer(viewer: Viewer) -> dict[str, Any]:
  data = _serialize_user(viewer)
  data.update({
    "has_liked": viewer.has_liked,
    "reply_text": viewer.reply_text or "",
    "is_spam_viewer": viewer.is_spam_viewer,
  })
  return data


def _serialize_story(story: Story, source: str = "active") -> dict[str, Any]:
  return {
    "pk": str(story.pk),
    "id": story.id,
    "code": story.code,
    "taken_at": story.taken_at.isoformat(),
    "media_type": story.media_type,
    "product_type": story.product_type or "",
    "thumbnail_url": str(story.thumbnail_url) if story.thumbnail_url else None,
    "video_url": str(story.video_url) if story.video_url else None,
    "source": source,
  }


def _serialize_media(media: Media) -> dict[str, Any]:
  return {
    "pk": str(media.pk),
    "id": media.id,
    "code": media.code,
    "taken_at": media.taken_at.isoformat(),
    "media_type": media.media_type,
    "product_type": media.product_type or "",
    "caption": (media.caption_text or "")[:200],
    "thumbnail_url": str(media.thumbnail_url) if media.thumbnail_url else None,
    "like_count": media.like_count,
    "comment_count": media.comment_count or 0,
    "view_count": media.view_count or 0,
    "play_count": media.play_count,
    "like_and_view_counts_disabled": media.like_and_view_counts_disabled,
  }


def _extract_insight_metrics(insights_data: dict[str, Any]) -> dict[str, Any]:
  """Flatten common insight metrics from instagrapi responses."""
  metrics: dict[str, Any] = {}
  inline = insights_data.get("inline_insights_node") or {}
  metric_list = inline.get("metrics") or inline.get("metric_list") or []

  for item in metric_list:
    name = item.get("name") or item.get("metric_name")
    value = item.get("value")
    if name and value is not None:
      metrics[name] = value

  for key in ("reach", "impressions", "views", "profile_views", "accounts_engaged"):
    if key in insights_data and insights_data[key] is not None:
      metrics[key] = insights_data[key]

  return metrics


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

  def get_stories(self, username: str, include_archived: bool = True) -> dict[str, Any]:
    cl = self._get_client(username)
    if not cl:
      return {"success": False, "error": "not_logged_in", "message": "Please log in first."}

    try:
      active = cl.user_stories(cl.user_id)
      stories = [_serialize_story(s, "active") for s in active]

      if include_archived:
        try:
          archived = cl.archive_stories(amount=30)
          active_pks = {s["pk"] for s in stories}
          for story in archived:
            if str(story.pk) not in active_pks:
              stories.append(_serialize_story(story, "archived"))
        except Exception:
          pass

      stories.sort(key=lambda s: s["taken_at"], reverse=True)

      return {
        "success": True,
        "count": len(stories),
        "stories": stories,
        "note": (
          "Stories are the only Instagram content where individual viewer accounts are exposed. "
          "Tap a story to see who viewed it."
        ),
      }
    except PleaseWaitFewMinutes as exc:
      return {
        "success": False,
        "error": "rate_limited",
        "message": "Instagram rate limit hit. Wait a few minutes and try again.",
        "detail": str(exc),
      }
    except Exception as exc:
      return {"success": False, "error": "fetch_failed", "message": str(exc)}

  def get_story_viewers(self, username: str, story_pk: str) -> dict[str, Any]:
    cl = self._get_client(username)
    if not cl:
      return {"success": False, "error": "not_logged_in", "message": "Please log in first."}

    try:
      viewers = cl.story_viewers(int(story_pk))
      serialized = [_serialize_viewer(v) for v in viewers]
      return {
        "success": True,
        "story_pk": story_pk,
        "viewer_count": len(serialized),
        "viewers": serialized,
      }
    except PleaseWaitFewMinutes as exc:
      return {
        "success": False,
        "error": "rate_limited",
        "message": "Instagram rate limit hit. Wait a few minutes and try again.",
        "detail": str(exc),
      }
    except Exception as exc:
      return {
        "success": False,
        "error": "fetch_failed",
        "story_pk": story_pk,
        "message": str(exc),
      }

  def get_posts(self, username: str, amount: int = 30) -> dict[str, Any]:
    cl = self._get_client(username)
    if not cl:
      return {"success": False, "error": "not_logged_in", "message": "Please log in first."}

    amount = max(1, min(amount, 50))

    try:
      medias = cl.user_medias(cl.user_id, amount=amount)
      posts = [_serialize_media(m) for m in medias]
      return {
        "success": True,
        "count": len(posts),
        "posts": posts,
        "note": (
          "Instagram does not expose who viewed individual posts — only total view/like counts. "
          "Use Insights (business/creator accounts) or Likers for engagement data."
        ),
      }
    except PleaseWaitFewMinutes as exc:
      return {
        "success": False,
        "error": "rate_limited",
        "message": "Instagram rate limit hit. Wait a few minutes and try again.",
        "detail": str(exc),
      }
    except Exception as exc:
      return {"success": False, "error": "fetch_failed", "message": str(exc)}

  def get_post_likers(self, username: str, media_pk: str, amount: int = 50) -> dict[str, Any]:
    cl = self._get_client(username)
    if not cl:
      return {"success": False, "error": "not_logged_in", "message": "Please log in first."}

    amount = max(1, min(amount, 100))

    try:
      likers = cl.media_likers(int(media_pk))
      if amount:
        likers = likers[:amount]
      serialized = [_serialize_user(u) for u in likers]
      return {
        "success": True,
        "media_pk": media_pk,
        "liker_count": len(serialized),
        "likers": serialized,
        "note": "Likers are accounts who liked the post, not viewers.",
      }
    except PleaseWaitFewMinutes as exc:
      return {
        "success": False,
        "error": "rate_limited",
        "message": "Instagram rate limit hit. Wait a few minutes and try again.",
        "detail": str(exc),
      }
    except Exception as exc:
      return {
        "success": False,
        "error": "fetch_failed",
        "media_pk": media_pk,
        "message": str(exc),
      }

  def get_post_insights(self, username: str, media_pk: str) -> dict[str, Any]:
    cl = self._get_client(username)
    if not cl:
      return {"success": False, "error": "not_logged_in", "message": "Please log in first."}

    try:
      raw = cl.insights_media(int(media_pk))
      metrics = _extract_insight_metrics(raw)
      return {
        "success": True,
        "media_pk": media_pk,
        "metrics": metrics,
        "raw_available": bool(metrics),
        "note": (
          "Post insights are aggregate counts (views, reach, impressions). "
          "Instagram does not provide a list of individual post viewers."
        ),
      }
    except UserError as exc:
      return {
        "success": False,
        "error": "not_business_account",
        "media_pk": media_pk,
        "message": (
          "Detailed insights require a Business or Creator account. "
          "Individual viewer identities are never available for posts."
        ),
        "detail": str(exc),
      }
    except PleaseWaitFewMinutes as exc:
      return {
        "success": False,
        "error": "rate_limited",
        "message": "Instagram rate limit hit. Wait a few minutes and try again.",
        "detail": str(exc),
      }
    except Exception as exc:
      return {
        "success": False,
        "error": "fetch_failed",
        "media_pk": media_pk,
        "message": str(exc),
      }

  def get_account_insights(self, username: str) -> dict[str, Any]:
    cl = self._get_client(username)
    if not cl:
      return {"success": False, "error": "not_logged_in", "message": "Please log in first."}

    try:
      raw = cl.insights_account()
      metrics = _extract_insight_metrics(raw)

      summary: dict[str, Any] = {}
      for section_key in ("activity", "content", "audience"):
        section = raw.get(section_key) or raw.get(f"{section_key}_tab") or {}
        if isinstance(section, dict):
          for k, v in section.items():
            if isinstance(v, (int, float, str)) and v is not None:
              summary[f"{section_key}_{k}"] = v

      return {
        "success": True,
        "metrics": metrics,
        "summary": summary,
        "note": (
          "Profile insights show aggregate metrics only. "
          "Instagram never reveals which accounts viewed your profile."
        ),
      }
    except UserError as exc:
      return {
        "success": False,
        "error": "not_business_account",
        "message": (
          "Account insights require a Business or Creator account. "
          "Instagram does not expose individual profile viewers to any third-party app."
        ),
        "detail": str(exc),
      }
    except PleaseWaitFewMinutes as exc:
      return {
        "success": False,
        "error": "rate_limited",
        "message": "Instagram rate limit hit. Wait a few minutes and try again.",
        "detail": str(exc),
      }
    except Exception as exc:
      return {"success": False, "error": "fetch_failed", "message": str(exc)}


instagram_service = InstagramService()
