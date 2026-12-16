# 📌 DueDash — Assignment Deadline Planner for Students

> Data Literacy Foundations · 2026 Fall · Assignment 4 (PRD & AI-Assisted Web Service)

**Live demo:** https://duedash-five.vercel.app  
**Repository:** https://github.com/gamja124/duedash

## Project overview

University students take 5–6 courses at once, and each course posts deadlines in a different place
(LMS, syllabus PDF, messenger group chats). DueDash is a lightweight web service that gathers every
assignment into **one prioritized list**, shows **how many days are left** with color-coded D-day labels,
and helps students **actually start working** with a Pomodoro focus timer linked to each assignment.

No sign-up and no server: all data is stored in the browser's `localStorage`.

## Main features

| Page | Feature |
| --- | --- |
| **Home** (`index.html`) | Service introduction, value proposition, and an **"Up next" widget** that shows your 4 nearest deadlines. |
| **Planner** (`planner.html`) | Add assignments (title, course, due date, priority, estimated hours) with form validation · D-day / hours-left labels with urgency colors · filter by status / course · keyword search · sort by due date or priority · weekly stats & progress bar · mark done / delete · sample data loader. |
| **Focus** (`focus.html`) | 25/5/15-minute Pomodoro timer with progress ring · link a session to an assignment (focus minutes are added to that task) · auto-switch to breaks · today's session log · Space-bar shortcut. |
| **Guide** (`guide.html`) | Getting-started steps, FAQ accordion, and a "clear all data" button. |

## Tech stack

- HTML5, CSS3 (CSS Grid/Flexbox, custom properties, responsive media queries)
- Vanilla JavaScript (ES2020), `localStorage` for persistence
- No build step, no dependencies · Deployed as a static site on **Vercel**

## Project structure

```
.
├── index.html        # Home
├── planner.html      # Planner (core feature)
├── focus.html        # Focus timer
├── guide.html        # Guide & FAQ
├── css/style.css     # Shared styles
├── js/
│   ├── store.js      # Data layer (localStorage) + shared helpers (D-day, toast, nav)
│   ├── home.js       # "Up next" widget
│   ├── planner.js    # Add / filter / sort / complete / delete
│   ├── focus.js      # Pomodoro timer + session logging
│   └── guide.js      # FAQ accordion + data reset
├── docs/
│   ├── PRD.html      # PRD + AI development report (source)
│   └── PRD.pdf       # PRD + AI development report (submission PDF)
└── vercel.json       # Vercel static config (clean URLs)
```

## Run locally

It is a static site, so any static file server works:

```bash
git clone https://github.com/gamja124/duedash.git
cd duedash
python -m http.server 5173     # or: npx serve .
```

Then open http://localhost:5173. (Opening `index.html` directly by double-click also works.)

## Deployment

Deployed on Vercel as a static project (no build command, output directory: project root) using the Vercel CLI:

```bash
npm i -g vercel
vercel login
vercel deploy --prod
```

Production URL: **https://duedash-five.vercel.app**

## Documents

- [PRD & AI Development Report (PDF)](docs/PRD.pdf)
