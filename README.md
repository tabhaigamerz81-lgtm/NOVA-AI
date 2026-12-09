# NOVA AI

A responsive, mobile-friendly AI assistant starter project. It includes:
- AI chat with selectable modes: assistant, study, coding, translation, writing, quiz and planning
- PDF text extraction and ask-a-PDF context (first 50 pages, up to 45,000 characters)
- Personal notes saved in the browser and downloadable as `.txt`
- Responsive desktop and mobile layout
- Server-side Gemini API calls; the API key is never placed in browser JavaScript

## 1. Requirements
- Node.js 18 or newer
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey)

## 2. Run locally
1. Download/extract this project.
2. Open the project folder in VS Code or a terminal.
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. Open `.env` and replace `put_your_api_key_here` with your Gemini API key.
6. Run `npm start`.
7. Open `http://localhost:3000`.

Never commit `.env` or share your API key. `.gitignore` excludes it.

## 3. Upload to GitHub
1. Create a new **empty** repository on GitHub.
2. Extract this ZIP.
3. Upload the project files and folders to the repository (not the ZIP itself).
4. Confirm `.env` is not uploaded.
5. Add a `README.md` if GitHub does not show it automatically.

You can also use Git:
```bash
git init
git add .
git commit -m "Initial NOVA AI app"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

## 4. Deploy
This project needs a Node.js server; GitHub Pages alone cannot run the backend.
Deploy the repository to a Node-compatible host such as Render, Railway, or a VPS:
- Build command: `npm install`
- Start command: `npm start`
- Environment variables: `GEMINI_API_KEY` and optionally `GEMINI_MODEL`
- Set `GEMINI_MODEL` to a model currently available to your API key (default: `gemini-2.5-flash`).

After deployment, open the public URL provided by your host.

## 5. Important notes
- AI responses require a working Gemini API key and internet connection.
- PDF processing happens in the browser. Scanned/image-only PDFs may not contain extractable text; OCR is not included.
- Notes are stored in that browser's local storage, not synced between devices.
- This is a starter app, not a production multi-user service. Before public launch, add authentication, rate limiting, usage limits, monitoring, and abuse protection.
- Do not expose your API key in frontend files or GitHub.
