Private gift website

Vercel and Netlify use the repository root. Publish only public/. Set SESSION_SECRET (32+ random characters), MALAK_PASSWORD and GIFT_DATA (gzip-compressed JSON encoded as base64) in the hosting dashboard. PREVIEW_KEY is optional. Keep all personal content and secrets out of Git. For local use create .env with these values and run npm start using Node 22. Run npm test for gate tests.
