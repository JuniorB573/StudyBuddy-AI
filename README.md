# StudyBuddy AI

**Live site:** https://studybuddy-ai-seven-alpha.vercel.app/  
**GitHub repository:** https://github.com/JuniorB573/StudyBuddy-AI

A clean, responsive, bilingual (**EN / FR**) front-end study assistant built around an **active recall-first** workflow, featuring user authentication (Email + Password & Google Sign-In), an Administrator Dashboard, voice dictation & audio playback, and course photo integration.

## Features

- **Account Onboarding & Google Sign-In**: Sign up with email & password or **Continue with Google**, upload a profile photo, and set your study level and weekly target.
- **Administrator Dashboard (`biahoujunior@gmail.com`)**: Automatically unlocks the Admin console when signing in with `biahoujunior@gmail.com`, offering platform metrics, registered user inspection/management, a global announcement banner, full JSON backup export, and Google OAuth Client ID configuration.
- **Voice Practice (Dictation & Listening)**:
  - **Speech-to-Text**: Dictate lesson notes or speak your recall answer aloud using your microphone (`SpeechRecognition` API).
  - **Text-to-Speech**: Listen to key takeaways, flashcards, and quiz questions aloud with adjustable playback speed (`0.85×`, `1.0×`, `1.2×`).
- **Course Photos & OCR**: Attach up to 6 photos per lesson (drag-and-drop, file picker, or `Ctrl+V` screenshot paste), preview them in a lightbox gallery, and extract text via in-browser OCR (Tesseract.js).
- **Recall-First Learning Loop**: Test what you remember before re-reading, inspect missed concepts with direct course excerpts, practice interactive flashcards, and take shuffled multiple-choice quizzes.

## Project Structure

```text
StudyBuddy-AI/
├── assets/
│   └── favicon.svg       # Brand icon
├── css/
│   └── styles.css        # Design tokens, auth screen, workspace, voice/photo & admin UI
├── js/
│   ├── i18n.js           # EN / FR translations and locale helpers
│   ├── storage.js        # Per-user & admin config localStorage persistence layer
│   ├── voice.js          # Web Speech API wrapper (TTS playback & STT dictation)
│   ├── study-engine.js   # Study set generator, recall scorer, PDF/TXT & image OCR extractor
│   ├── auth.js           # Email/password auth, Google Sign-In, avatar compression, admin role
│   └── app.js            # Main UI controller, admin dashboard, and event wiring
├── .gitignore
├── index.html            # Application entry point
├── LICENSE               # MIT License
├── README.md
└── vercel.json           # Static deployment headers
```

## Run Locally

Open `index.html` directly in your browser, or serve the folder locally:

```bash
npx serve .
```

There is no build step or package installation required.

## Deploy to GitHub & Vercel

1. Push this repository to GitHub:
   ```bash
   git remote add origin https://github.com/<your-username>/StudyBuddy-AI.git
   git branch -M main
   git push -u origin main
   ```
2. In **Vercel**, click **Add New → Project** and import your GitHub repository.
3. Choose **Other** as the framework preset, leave the build command empty, set the output directory to `.`, and click **Deploy**.
4. *(Optional)* To enable live Google OAuth sign-in on your Vercel domain, create a Web OAuth Client ID in Google Cloud Console, add your Vercel URL to Authorized JavaScript origins, sign in as `biahoujunior@gmail.com`, and paste the Client ID inside **Admin dashboard → Platform settings**.

## Scope & Notes

- User accounts, study sets, photos, quiz scores, and scheduled reviews are stored locally in the browser (`localStorage`).
- Voice dictation relies on browser `SpeechRecognition` support (Chrome / Edge).
- Study set generation uses client-side text analysis so the app runs cleanly without a backend server.
