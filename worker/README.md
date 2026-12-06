# StudySpace AI Tutor API

This Cloudflare Worker securely proxies StudySpace chat requests to Groq using `openai/gpt-oss-120b`.

## Deploy

1. Create/sign in to a Cloudflare account (have a parent/guardian help with account and billing setup if needed).
2. Install Node.js, then from this folder run:

   ```bash
   npm install -g wrangler
   npx wrangler login
   npx wrangler secret put GROQ_API_KEY
   npx wrangler deploy
   ```

3. When prompted by `wrangler secret put`, paste your Groq API key. Do not put it in a source file, commit, browser code, or chat.
4. Copy the Worker URL printed by deployment. It should look like `https://studyspace-ai-tutor.<your-subdomain>.workers.dev`.
5. In the repository's `index.html`, replace `https://YOUR-WORKER-NAME.YOUR-SUBDOMAIN.workers.dev/api/chat` in `TUTOR_API_URL` with your Worker URL plus `/api/chat`.
6. Commit and push the updated `index.html`. GitHub Pages will publish the frontend.

## Security notes

- The Groq key is read only from the Worker secret `GROQ_API_KEY`; it is never sent to the browser.
- CORS is restricted to the StudySpace GitHub Pages origin and local development.
- Requests are validated and limited in size; chat history is kept in browser memory only and is not saved to localStorage by StudySpace.
- Configure a Cloudflare rate-limiting rule for `/api/chat` before sharing the site publicly, and set a usage/billing limit with the AI provider. CORS is not authentication and does not prevent automated API abuse.
- Never commit `.dev.vars`, API keys, or other secrets.

## Local development

Create a local-only `.dev.vars` file inside this folder containing:

```dotenv
GROQ_API_KEY=your_key_here
```

Then run `npx wrangler dev` from this folder. The root `.gitignore` excludes `.dev.vars`.
