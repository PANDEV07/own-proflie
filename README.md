# Portfolio — I Nyoman Rangga Pandy Aria

A personal portfolio website styled as a **blue-yellow digital ID card**, built with **pure HTML, CSS, and JavaScript (`index.html`)** on the frontend and **Vercel Serverless Functions (`api/`) + Vercel Blob + SQLite (`sql.js` WASM)** on the backend for global live CV auto-updates.

- **Live Website:** https://own-proflie.vercel.app
- **GitHub:** https://github.com/PANDEV07/own-proflie

## Key Features
- **Blue-Yellow Portfolio ID Card:** Profile photo, role, location, career highlights, and quick links to GitHub, LinkedIn, and CV.
- **GitHub Repository Showcase (`@PANDEV07`):** Displays public repositories with **Live Demo** & **GitHub Code** links, language filters, live search, and one-click sync with the GitHub API.
- **Education & Experience Timeline:** Filterable timeline covering Work Experience, Education (ITB STIKOM Bali), and Organizational Leadership.
- **Global Live CV Auto-Update (Vercel Blob + Cloud SQLite):**
  - Unlock **Admin Mode** with `ADMIN_PIN`, upload a new `.pdf`, `.txt`, or `.json` CV directly on the website, and it automatically parses your resume, stores the CV file in **Vercel Blob**, updates the real **SQLite 3 database (`portfolio/database.sqlite`)**, and publishes live for **all visitors immediately** — no `git push` required!
- **Persistent Light & Dark Mode:** Theme preference is saved across reloads in `localStorage` and SQLite.

## Environment Variables (Vercel)
- `BLOB_READ_WRITE_TOKEN` — Automatically connected via the `own-profile-blob` Vercel Blob store.
- `ADMIN_PIN` — Encrypted Admin PIN/password required to publish CV uploads and profile edits globally (changeable anytime in Vercel Project Settings → Environment Variables).
