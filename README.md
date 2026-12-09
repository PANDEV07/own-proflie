# Portfolio — I Nyoman Rangga Pandy Aria

A personal portfolio website styled as a **blue-yellow digital ID card**, built with **pure single-file HTML, CSS, and JavaScript (`index.html`)** with zero frameworks, connected to GitHub (`PANDEV07`), SQLite WASM, and Vercel.

- **Live Website:** https://own-proflie.vercel.app
- **GitHub:** https://github.com/PANDEV07/own-proflie

## Key Features
- **Blue-Yellow Portfolio ID Card:** Profile photo, role, location, career highlights, and quick links to GitHub, LinkedIn, and CV.
- **GitHub Repository Showcase (`@PANDEV07`):** Displays public repositories with **Live Demo** & **GitHub Code** links, language filters, live search, and one-click sync with the GitHub API.
- **Education & Experience Timeline:** Filterable timeline covering Work Experience, Education (ITB STIKOM Bali), and Organizational Leadership.
- **Inline PDF CV Viewer & Importer:** Displays `assets/I-Nyoman-Rangga-Pandy-Aria-resume.pdf` directly on the page with Download PDF, Fullscreen view, and **Import New CV** (PDF/TXT/JSON).
- **Persistent Light & Dark Mode:** Theme preference is saved across reloads in `localStorage` and SQLite.
- **SQLite Database (`sqlite/sqlite` via WASM):** Stores profile data, GitHub repo cache, timeline, and imported CVs in browser IndexedDB with a built-in SQL Inspector and `.sqlite` export/import.
