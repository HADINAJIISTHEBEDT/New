# Instagram DM Sender

A local web app to send Instagram direct messages — including **message requests** to private accounts you don't follow.

## What it does

- Log in with your Instagram username and password (session saved locally)
- Send a DM to one user or bulk-send to many usernames
- Handles **private accounts** by sending a **Message Request** (the same as tapping "Message" on their profile in the app)
- Clear errors when Instagram blocks the send (e.g. recipient disabled message requests)

## What it cannot do

Instagram enforces messaging privacy at the platform level. This app **cannot bypass**:

| Situation | Result |
|-----------|--------|
| Private account, they don't follow you | Message goes to **Message Requests** (usually works) |
| User disabled message requests | **Blocked** — `DirectMessageRequestsDisabled` |
| User only allows messages from people they follow | **Blocked** |
| User blocked you | **Blocked** |
| Spam / rate limits | Temporary block from Instagram |

There is no legitimate way to force a message into someone's main inbox if Instagram restricts it.

## Quick start

```bash
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Open [http://localhost:8000](http://localhost:8000) in your browser.

## Usage

1. **Log in** with your Instagram credentials. If Instagram asks for verification, enter the code from email/SMS.
2. **Single send** — enter recipient username and message.
3. **Bulk send** — one username per line, same message to all. Use a 3+ second delay to reduce rate limits.

## API

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/login` | POST | `{ username, password, verification_code? }` |
| `/api/logout` | POST | `?username=` |
| `/api/status` | GET | `?username=` |
| `/api/send` | POST | `{ username, target_username, text }` |
| `/api/send-bulk` | POST | `{ username, targets[], text, delay_seconds? }` |

## Security notes

- Sessions are stored in `sessions/` on the server — not your password.
- Run locally; do not expose this on a public server without proper auth.
- Automating Instagram may violate Meta's Terms of Service. Use responsibly and at your own risk.

## Troubleshooting

- **Challenge / 2FA**: Enter the verification code when prompted.
- **Rate limits**: Wait 15–60 minutes; increase bulk delay.
- **403 errors**: Often account health or recipient restrictions — not a code bug.
- **Login fails**: Try logging in on the official app first, then retry.
