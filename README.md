## Email Writer – Chrome Extension + Spring Boot Backend

An AI-powered email reply assistant that integrates into Gmail via a Chrome extension and uses a Spring Boot backend to call the Gemini API for generating suggested replies.

### Project Structure

- `email-writer-ext/`: Chrome extension content script that injects an "AI Suggestion" button into Gmail compose/reply toolbars and calls the backend to generate a reply.
- `email-writer-sb/`: Spring Boot backend that exposes a single endpoint to generate email replies by calling the Gemini API.
- `email-writer-frontend/`: Optional demo React app (Vite) to manually call the backend from a UI outside of Gmail. Not required for using the extension.

### How It Works

1. The Chrome extension runs on `mail.google.com` and watches for compose/reply UI elements.
2. When detected, it renders a compact panel near the toolbar with controls:
   - Mode: Reply or New Email
   - Tone: Professional, Casual, Friendly (optional)
   - Additional Guidance: Freeform instructions (optional)
   - Context (for New Email mode): Freeform context used to compose a new email
3. Clicking "Generate" collects the appropriate content (reply uses detected thread content; compose uses provided context) and posts to `POST /api/email/generate` at `http://localhost:8080`.
4. The backend builds a tailored prompt (respecting mode, tone, and guidance) and calls the Gemini API (`GEMINI_API_URL`) using your `GEMINI_API_KEY`.
5. The generated text is returned to the extension and inserted into the active Gmail editor.

### Prerequisites

- Java 23 (as configured in `email-writer-sb/pom.xml`)
- Maven (wrapper is included: `./mvnw`)
- Chrome/Chromium-based browser (to load the extension)
- A valid Google Generative Language (Gemini) API key

### Backend – Setup & Run

Export the required environment variables and start the Spring Boot app:

```bash
export GEMINI_API_URL=https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent
export GEMINI_API_KEY=YOUR_API_KEY
cd email-writer-sb
./mvnw spring-boot:run
```

The backend reads these via `application.properties`:

- `gemini.api.url=${GEMINI_API_URL:}`
- `gemini.api.key=${GEMINI_API_KEY:}`

Endpoint:

- `POST http://localhost:8080/api/email/generate`
  - Body JSON: `{ "emailContent": string, "tone": string, "mode": "reply"|"compose", "guidance": string }`
  - Returns: generated email body as plain text

Key classes:

- `EmailGeneratorController` – exposes `/api/email/generate`
- `EmailGeneratorService` – builds the prompt, calls Gemini via `WebClient`, extracts the text
- `EmailRequest` – request body model (`emailContent`, `tone`)

### Chrome Extension – Setup & Use

1. Ensure the backend is running on `http://localhost:8080`.
2. In Chrome, go to `chrome://extensions` → toggle on Developer mode → Load unpacked → select the `email-writer-ext` folder.
3. Open Gmail and start a reply/compose. The extension injects a panel with controls. Choose a mode, optionally set tone/guidance/context, then click "Generate".

Notes:

- The extension content script is defined in `email-writer-ext/manifest.json` and runs on `*://mail.google.com/*`.
- It posts to `http://localhost:8080/api/email/generate` and inserts the text into the active Gmail editor.

### Optional Demo UI (React)

Located in `email-writer-frontend/`. This is not needed for the extension, but you can use it to test the backend manually.

Run locally:

```bash
cd email-writer-frontend
npm install
npm run dev
```

It will call `http://localhost:8080/api/email/generate` with the content and an optional tone and display the response.

### Troubleshooting

- Button not appearing in Gmail:
  - Reload the extension and the Gmail tab.
  - Ensure the compose/reply UI is visible; the script waits for toolbar nodes.

- Network/API errors when generating:
  - Verify the backend is running on `http://localhost:8080`.
  - Confirm `GEMINI_API_URL` and `GEMINI_API_KEY` are exported in the same shell running the backend.
  - Check the browser console and backend logs for details.

- CORS issues:
  - The backend allows all origins via `@CrossOrigin(origins = "*")` on the controller. If you restrict it, update allowed origins accordingly.

- Gmail editor not receiving text:
  - The extension targets the editor via `[role="textbox"][g_editable="true"]` and inserts text with `document.execCommand('insertText', false, generatedReply)`. If Gmail changes DOM, selectors may need updates.

### Security

- Do not hardcode your API key in the repo. Use environment variables as shown above.
- The extension communicates only with your local backend and does not talk to Gemini directly.

### License

MIT (or your preferred license)


