# StudyBuddy AI

A clean, responsive, bilingual (**EN / FR**) front-end study assistant built around an **active recall-first** workflow. Students sign up to create a personal workspace, paste lesson notes or upload `.txt`, `.md`, or text-based `.pdf` files, test what they remember first, review flashcards, and take shuffled multiple-choice quizzes.

## Features

- **Account Onboarding & Personalization**: Sign up, sign in, edit profile & weekly study goal, export study sets as JSON, or explore via an interactive demo account. Greetings, avatar initials, and weekly targets personalize automatically to the signed-in user.
- **Recall-First Learning Loop**: Write what you remember without looking at your notes; StudyBuddy checks key concept coverage (accent-insensitive), highlights gaps with direct excerpts from your notes, and lets you schedule reviews for the next day.
- **Interactive Flashcard Deck**: Step through cards, reveal answers, and mark cards as mastered or needing review.
- **Shuffled Quiz Mode**: Randomized answer order, per-question feedback with supporting excerpts from your notes, and tracked best quiz scores.
- **File Support & Samples**: Drag-and-drop or browse `.txt`, `.md`, and text-based `.pdf` files (via PDF.js when online), or load built-in EN/FR sample lessons in one click.
- **Bilingual UI (EN / FR)**: Instant language switching in the top bar with persisted preference and locale-formatted dates.

## Project Structure

```text
StudyBuddy-AI/
├── assets/
│   └── favicon.svg       # Brand icon
├── css/
│   └── styles.css        # Design tokens, auth screen, workspace, and responsive styles
├── js/
│   ├── i18n.js           # EN / FR translations and locale helpers
│   ├── storage.js        # Per-user localStorage persistence layer
│   ├── study-engine.js   # Study set generator, recall scorer, and file/PDF text extractor
│   ├── auth.js           # Registration, sign-in, demo mode, and profile updates
│   └── app.js            # Main UI controller and event wiring
├── .gitignore
├── index.html            # Application entry point
├── LICENSE               # MIT License
├── README.md
└── vercel.json           # Static deployment headers
```

## Run Locally

Open `index.html` directly in your browser, or serve the folder locally with any static server:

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

## Scope & Notes

- User accounts, study sets, quiz scores, and scheduled reviews are stored locally in the browser (`localStorage`).
- Study set generation uses client-side text analysis so the prototype works with zero backend dependencies. Connecting an LLM API and server-side database is the natural next step for production.
