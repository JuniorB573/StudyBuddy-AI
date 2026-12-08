# StudyBuddy AI

**Live site:** https://studybuddy-ai-seven-alpha.vercel.app/  
**GitHub repository:** https://github.com/JuniorB573/StudyBuddy-AI

A clean, responsive, bilingual (**EN / FR**) front-end study assistant built around an **active recall-first** workflow, featuring user authentication (Email + Password & Google Sign-In), an Administrator Dashboard, voice dictation & audio playback, scanned-PDF & image OCR, a Cloudflare Worker AI backend proxy, and a full-space Study Studio.

## Features

- **Account Onboarding & Google Sign-In**: Sign up with email & password or **Continue with Google**, upload a profile photo, and set your study level and weekly target.
- **Real AI Engine via Cloudflare Worker (`cloudflare-worker/worker.js`)**: Keeps your Gemini or OpenAI/Groq API key strictly secret on Cloudflare's edge while generating deep, level-adapted (`Middle school` / `High school` / `University`) overviews, concept definitions, flashcards, and 4-choice quizzes with explanations. Also supports an optional direct browser API key or the built-in local fallback engine.
- **Full-Space Study Studio & LaTeX-Styled PDF Export**: Expandable full-screen study workspace with direct compiled academic **PDF export** (LaTeX-style serif layout, framed concept boxes, flashcards, and quiz answer key), **`.tex` LaTeX source export**, and print support.
- **Scanned PDF (Beamer / Images) & Photo OCR**: Extracts selectable text from PDFs, automatically falls back to page-by-page OCR on scanned PDFs with selectable page ranges, and supports up to 6 course photos per lesson (drag-and-drop or `Ctrl+V`).
- **Voice Practice (Dictation & Listening)**: Dictate notes or speak recall answers aloud (`SpeechRecognition`), and listen to summaries, flashcards, and quiz questions at `0.85×`, `1.0×`, or `1.2×`.
- **Administrator Dashboard (`biahoujunior@gmail.com`)**: Automatically unlocks when signing in with `biahoujunior@gmail.com` for user management, global announcements, Worker/OAuth config, and full JSON backup export.

## Project Structure

```text
StudyBuddy-AI/
├── assets/
│   └── favicon.svg
├── cloudflare-worker/
│   ├── worker.js         # Edge AI proxy for Gemini / OpenAI-compatible APIs
│   └── wrangler.toml     # Cloudflare Worker configuration
├── css/
│   └── styles.css
├── js/
│   ├── i18n.js           # EN / FR translations and locale helpers
│   ├── storage.js        # Per-user, admin, and AI config localStorage layer
│   ├── voice.js          # Web Speech API (TTS playback & STT dictation)
│   ├── pdf-export.js     # Academic LaTeX-styled PDF & .tex source generator
│   ├── study-engine.js   # Worker/AI client, smarter fallback, PDF & OCR extractor
│   ├── auth.js           # Email/password auth, Google Sign-In, avatar compression, admin role
│   └── app.js            # Main UI controller, Study Studio, and Admin dashboard
├── .gitignore
├── index.html
├── LICENSE
├── README.md
└── vercel.json
```

## Deploy the Cloudflare Worker (Keep Your API Key Secret)

1. Go to **Cloudflare Dashboard → Workers & Pages → Create → Create Worker** (name it e.g. `studybuddy-ai-worker`).
2. Paste the contents of [`cloudflare-worker/worker.js`](cloudflare-worker/worker.js) and click **Deploy**.
3. Open **Settings → Variables and Secrets** and add:
   - **Secret**: `GEMINI_API_KEY` = your Google AI Studio key *(or `OPENAI_API_KEY`)*
   - **Variable** *(optional)*: `ALLOWED_ORIGIN` = `https://studybuddy-ai-seven-alpha.vercel.app`
4. Copy your Worker URL (e.g. `https://studybuddy-ai-worker.<your-subdomain>.workers.dev`) and paste it into **AI & Worker** (or **Admin dashboard → Default Cloudflare Worker AI URL**) in StudyBuddy AI.

## Deploy Front-End to Vercel

1. Import `JuniorB573/StudyBuddy-AI` in **Vercel**.
2. Choose **Other** as the framework preset, leave build command empty, set root/output directory to `.`, and click **Deploy**.
