# 🏛️ MGIT PYQ Hub

[![Live Site](https://img.shields.io/badge/Live%20Site-mgit--pyq--hub.vercel.app-2563eb.svg)](https://mgit-pyq-hub.vercel.app/)
[![Curriculum](https://img.shields.io/badge/Curriculum-MGIT%20CSE%20%7C%20MR--25-1e3a8a.svg)](https://mgit.ac.in)
[![Google Drive](https://img.shields.io/badge/Google%20Drive-Direct%20Access-0f9d58.svg)](https://drive.google.com/drive/folders/1ACP5xm7NUdgXR7Go0sUV_5lULXVKGzrF?usp=sharing)
[![License: MIT](https://img.shields.io/badge/License-MIT-slate.svg)](LICENSE)

> **Your all-in-one study platform for MGIT CSE Notes, Previous Year Questions (PYQs), Practice Tools, and Direct Google Drive Folders (Semesters I–IV · MR-25).**

🌐 **Live Website:** [https://mgit-pyq-hub.vercel.app](https://mgit-pyq-hub.vercel.app/)

---

## 📁 Direct Google Drive Links

Jump straight into the shared Google Drive folders anytime:

| Folder | Direct Link |
| :--- | :--- |
| **Main Hub Drive (All Semesters)** | [Open Main Drive Folder](https://drive.google.com/drive/folders/1ACP5xm7NUdgXR7Go0sUV_5lULXVKGzrF?usp=sharing) |
| **Semester 1** | [Open SEM 1 Drive](https://drive.google.com/drive/folders/11_vmk8TTRl-_cQZLKqR3XPtV0e674KbF) |
| **Semester 2** | [Open SEM 2 Drive](https://drive.google.com/drive/folders/1e3nXCGZOJCMnV3NWg8F0gD0UFpiae0lZ) |
| **Semester 3** | [Open SEM 3 Drive](https://drive.google.com/drive/folders/1v_S2vjhz1mAkgfUk1WHkxIcyEMS_RlNr) |
| **Semester 4** | [Open SEM 4 Drive](https://drive.google.com/drive/folders/1F2NJHv9Wlxy1LidxsZrYf7gIQfwd3rYe) |

---

## ✨ What MGIT PYQ Hub Offers

- **Semester-Wise Library (Semesters I–IV):** Clean home entrance with direct navigation into subjects, **Notes & Resources**, **Previous Year Questions (PYQs)**, and matching Google Drive folders.
- **Built-in Study Experience:** In-site Notes Reader, PYQ filters & recurrence tags, Quiz & Flashcard revision mode, and saved study progress.
- **AI Study Assistant:** Integrated Gemini assistant backed by a secure server-side `/api/gemini` endpoint (`GEMINI_API_KEY` configured privately on Vercel).
- **Light & Dark Mode + PWA Support:** Smooth responsive UI for desktop and mobile with Add-to-Home-Screen install support and a guided onboarding tour for first-time visitors.
- **Privacy-First Contributions & Feedback:** No student login or roll-number tracking required.

---

## 📁 Repository Overview

```text
├── index.html                  # Single-page application shell
├── app.js                      # Navigation, study views, AI chat, onboarding & rating UI
├── style.css                   # Base light stylesheet & responsive layout
├── css/                        # Dark theme & study-library component styles
├── data/                       # Semester catalog & runtime PYQ/practice bundles
├── api/gemini.js               # Server-side Vercel function for AI Study Assistant
├── server.js                   # Local Node HTTP preview server
├── sw.js                       # Service worker & offline shell caching
├── manifest.webmanifest        # PWA manifest & icons
├── scripts/                    # Data build, cache stamping & verification utilities
├── AGENTS.md                   # Coding guidelines for AI/developer workflows
├── vercel.json                 # Vercel headers & SPA routing config
└── LICENSE                     # MIT License
```

---

## 🚀 Local Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/Amaanuddin-Ahmed/MGIT-PYQ-Hub.git
   cd MGIT-PYQ-Hub
   ```
2. Start the local preview server:
   ```bash
   node server.js
   ```
3. Open [http://127.0.0.1:5050](http://127.0.0.1:5050) in your browser *(note: study banks load over HTTP, so use the local server rather than opening `index.html` via `file://`)*.

### Useful Commands
- `npm run verify` — Run syntax and runtime integrity checks (`scripts/verify-all.js`)
- `npm run build:runtime-data` — Rebuild lightweight runtime data bundles after updating `pyq-data.js`
- `npm run stamp` — Stamp the current build commit hash into `sw.js` and `version.json` before production deploys

---

## 🔒 Security & Privacy

- Never commit `.env`, `.env.local`, or private API keys (`GEMINI_API_KEY`, Supabase service keys) to Git. Configure environment variables privately in Vercel / local `.env.local`.
- The public site requires no visitor accounts or sign-in.

---

## 💬 Feedback & Connect

- **WhatsApp:** [Got an idea? Help improve it](https://wa.me/916303191696)
- **Rate the Hub:** [Share quick feedback](https://tally.so/r/8N1QaP)
- **Maintainer:** [Amaan](https://www.linkedin.com/in/amaanuddin-ahmed-725617340)
