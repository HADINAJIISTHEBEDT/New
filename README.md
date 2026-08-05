# Instagram Viewer Analytics

A local web app to see **who viewed your Instagram stories** and aggregate engagement metrics for your posts and profile.

## What it can show

| Content | Individual accounts | Aggregate metrics |
|---------|---------------------|-------------------|
| **Stories** | ✅ Full viewer list (username, profile pic, liked/replied) | Viewer count |
| **Posts** | ❌ Instagram does not expose post viewers | Views, likes, comments, insights (Business/Creator) |
| **Profile** | ❌ Instagram does not expose profile viewers | Insights totals (Business/Creator) |
| **Post likers** | ✅ Who liked a post (engagement, not views) | Liker count |

**Important:** Instagram intentionally hides who viewed your profile and regular posts. This is a platform limitation — no third-party app can bypass it. Stories are the only content type where Instagram reveals individual viewer accounts.

## Quick start

```bash
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Open [http://localhost:8000](http://localhost:8000) in your browser.

## Usage

1. **Log in** with your Instagram credentials. Enter a verification code if Instagram prompts for 2FA/challenge.
2. **Story viewers** — Load your active and archived stories, then click a story to see every account that viewed it.
3. **Posts** — Load recent posts for view/like counts; click a post for insights (Business/Creator) and likers.
4. **Account insights** — Aggregate profile metrics for Business/Creator accounts.

## API

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/login` | POST | `{ username, password, verification_code? }` |
| `/api/logout` | POST | `?username=` |
| `/api/status` | GET | `?username=` |
| `/api/stories` | GET | `?username=&include_archived=true` |
| `/api/stories/{story_pk}/viewers` | GET | `?username=` |
| `/api/posts` | GET | `?username=&amount=30` |
| `/api/posts/{media_pk}/likers` | GET | `?username=&amount=50` |
| `/api/posts/{media_pk}/insights` | GET | `?username=` |
| `/api/account/insights` | GET | `?username=` |

## Security notes

- Sessions are stored in `sessions/` on the server — not your password.
- Run locally; do not expose on a public server without proper authentication.
- Automating Instagram may violate Meta's Terms of Service. Use responsibly and at your own risk.

## Troubleshooting

- **Challenge / 2FA**: Enter the verification code when prompted.
- **Rate limits**: Wait 15–60 minutes before retrying.
- **Not a business account**: Post/profile insights require Business or Creator account type.
- **Empty story viewers**: Viewer lists expire after stories age out of archives, or if no one viewed yet.
- **Login fails**: Try logging in on the official app first, then retry.
