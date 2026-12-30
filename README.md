# aaronthomaswrites

Website for picture book author Aaron Thomas, hosted on Cloudflare.

- `public/`: everything visitors can see (the site, headshot and error page)
- `contact-form-script.gs`: Google Apps Script that emails contact form messages to the author
- `cloudflare.config.ts`: Cloudflare settings

## Cloudflare build settings

- Production branch: `main`
- Build command: leave empty
- Deploy command: `npx cf deploy ./public`

Every push to `main` updates aaronthomaswrites.com automatically.

## Contact form

The form is not connected yet. After deploying the script, put its web app URL in `FORM_URL` in `public/index.html`.
