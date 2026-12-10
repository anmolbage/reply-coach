# Reply Coach

A phone app for following up with leads. Paste what the customer said (or pick a moment), and it drafts 2–3 warm, familiar messages that follow the branch's conversation guidelines: **care → one life benefit → one easy next step**. It can also check your own draft against the 5-point checklist and give you a better version.

Hosted free on GitHub Pages, installs to the home screen, and keeps every lead's conversation on the phone. The AI runs through a small Google Apps Script, so your AI key never sits in this repo.

---

## Setup — about 10 minutes, one time

### 1. Get an AI key
- **Claude (recommended):** create a key at console.anthropic.com → API Keys. Pay-as-you-go; each suggestion is a short request.
- **Or Gemini:** create a key at aistudio.google.com, and set the model name you want in `GEMINI_MODEL`.

### 2. Create the Apps Script
1. Go to script.google.com → **New project**, name it `Reply Coach API`.
2. Replace `Code.gs` with the contents of `apps-script/Code.gs` from this repo. Save.
3. **Project Settings (⚙) → Script properties → Add**:
   - `APP_KEY` → a PIN you choose (e.g. a 6-digit number). Staff type this in the app once.
   - `ANTHROPIC_API_KEY` → your Claude key (or `GEMINI_API_KEY` + `GEMINI_MODEL`).
4. In the editor, choose **`testSetup`** → **Run**. Allow permissions. The log should end with a reply containing "ready".

### 3. Deploy the API
**Deploy → New deployment → ⚙ Web app** → Execute as **Me** → Who has access **Anyone** → **Deploy**. Copy the URL ending in `/exec`.

> "Anyone" only means the URL is reachable. Every request must carry your `APP_KEY`, and the script caps use at 300 requests a day (change `DAILY_LIMIT` in Code.gs).

### 4. Point the app at it
Edit `js/config.js` on GitHub and paste the `/exec` URL into `API_URL`. Commit.

### 5. Turn on GitHub Pages
Repo → **Settings → Pages → Source: Deploy from a branch → `main` / `(root)` → Save**. After a minute the app is live at `https://anmolbage.github.io/reply-coach/`.

### 6. Install on phones
Open the link in Chrome → ⋮ → **Add to Home screen**. On first open, enter the `APP_KEY` PIN under ⚙.

---

## Using it

| Tab | What you do | What you get |
| --- | --- | --- |
| **They replied** | Paste the customer's message | 2–3 drafts, the next follow-up day, one thing to avoid |
| **Situation** | Tap a moment (e.g. *Call not reachable*) or describe it | Drafts for that moment |
| **I sent** | Log what you actually sent | The thread stays accurate for the next suggestion |
| **Check my draft** | Paste your own message | Score out of 5, ✓/✗ per check, a better version |

One-tap refinements under every suggestion: *More familiar · More human · Add one benefit · Propose a specific time · Shorter · In Hindi…*  
**?** opens the guidelines; 🎙 dictates (Chrome on Android).

---

## Privacy
- Leads and conversations are stored **only on that phone** (browser storage). Clearing browser data removes them.
- Messages you ask about are sent to the AI provider through your Apps Script to draft replies. Don't paste account numbers, Aadhaar or other ID numbers.

## Files
```
index.html               the app
js/config.js             ← the only file you edit (API_URL)
manifest.json, sw.js     install + offline shell
icons/                   app icons
apps-script/Code.gs      the AI proxy, pasted into Google Apps Script
```

## After editing Code.gs
Deploy → Manage deployments → ✏ → Version: **New version** → Deploy. The URL stays the same.
