# Talent Reveal Quiz

Discover your hidden talent in 12 questions. Each answer adds points to one or more of 20 talent categories; at the end you see your top talent with description, strengths, famous examples, and suggested careers.

## How to run

Open the quiz in a browser over HTTP (not `file://`) so that `questions.json` and `talents.json` load correctly.

**Option 1 – VS Code / Cursor**  
Use the “Live Server” extension: right-click `index.html` → “Open with Live Server”.

**Option 2 – Node (one-off server)**  
From the project folder:

```bash
npx --yes serve .
```

Then open the URL shown (e.g. http://localhost:3000).

**Option 3 – Python**  
From the project folder:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

## Features

- **12 questions per session** – randomly chosen from a pool of 100, with optional branching.
- **Branching** – any answer in `questions.json` can include a `"next": "q42"` field to force the next question; otherwise the next question is chosen at random from those not yet asked.
- **Scoring** – each answer has a `points` object (e.g. `{"Visionary": 2}`). Totals are computed per talent; the highest score wins (random tie-break if tied).
- **Result page** – shows talent name, description, strengths, famous people, suggested careers, and share links (Twitter/X, Facebook, LinkedIn).

## Editing content

- **Questions** – edit `questions.json`. Each question has `id`, `text`, and `answers`. Each answer has `option`, `text`, `points`, and optionally `next`.
- **Talents** – edit `talents.json`. Each talent has `id`, `name`, `emoji`, `description`, `strengths` (array), `famous`, and `careers`. Use the same `id` values in `points` in `questions.json`.

## Files

- `index.html` – structure and screens (start, quiz, result).
- `styles.css` – layout, theme, responsive and optional animations.
- `app.js` – loading data, state, 12-question flow, branching, scoring, result and share links.
- `questions.json` – 100 questions and answers with points and optional `next`.
- `talents.json` – 20 talent definitions.
