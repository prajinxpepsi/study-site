# StudySpace AI Tutor API

This Cloudflare Worker securely proxies StudySpace chat requests to Google's Gemini API using the `gemini-3.8-flash` model.

## Deploy or update

1. Create/sign in to a Cloudflare account (have a parent/guardian help with account and billing setup if needed).
2. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey). Choose the free tier; do not enable paid billing just to follow this setup.
3. From this folder, run:

   ```bash
   npm install -g wrangler
   npx wrangler login
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler deploy
   ```

4. When prompted by `wrangler secret put`, paste your Gemini API key. Do not put it in a source file, commit, browser code, or chat.
5. Keep the existing Worker URL in the repository's `index.html`. The frontend already calls `/api/chat` on that Worker.
6. Commit and push any changes. GitHub Pages will publish the frontend.

If this Worker was previously deployed with Groq, setting the new `GEMINI_API_KEY` secret and deploying this version switches it to Gemini. The old `GROQ_API_KEY` secret is no longer used and can be removed from the Worker secrets in Cloudflare.

## Free-tier notes

- Gemini's free tier has model availability and request/token limits; it is not unlimited. Check current limits in [Google AI Studio](https://ai.google.dev/gemini-api/docs/rate-limits) and current pricing at [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing).
- The current model configured here is `gemini-3.8-flash`, listed with free input/output pricing on Google's pricing page. Availability and limits can change.
- Google's free tier may use submitted content to improve Google products. StudySpace warns users not to share private or sensitive information.
- If the free quota is reached, the Worker returns a message asking the user to try again later. It does not automatically switch to paid billing.

## Security notes

- The Gemini key is read only from the Worker secret `GEMINI_API_KEY`; it is never sent to the browser.
- CORS is restricted to the StudySpace GitHub Pages origin and local development.
- Requests are validated and limited in size; chat history is kept in browser memory only and is not saved to localStorage by StudySpace.
- Configure a Cloudflare rate-limiting rule for `/api/chat` before sharing the site publicly. CORS is not authentication and does not prevent automated API abuse.
- Never commit `.dev.vars`, API keys, or other secrets.

## Local development

Create a local-only `.dev.vars` file inside this folder containing:

```dotenv
GEMINI_API_KEY=your_key_here
```

Then run `npx wrangler dev` from this folder. The root `.gitignore` excludes `.dev.vars`.
