# aaronthomaswrites

Website for picture book author Aaron Thomas, hosted on Cloudflare.

- `public/`: everything visitors can see (the site, headshot and error page)
- `public/scene.js`: the live 3D desk on the home page (`desk.jpg` and `desk-phone.jpg` are the still pictures shown while it loads or without WebGL)
- `public/motion.js`: story card animations and scroll effects
- `public/vendor/three.min.js`: the parts of three.js the desk uses; rebuild with `npm run vendor` after changing `src/three-parts.js`
- `contact-form-script.gs`: Google Apps Script that emails contact form messages to the author
- `cloudflare.config.ts`: Cloudflare settings

## Cloudflare build settings

- Production branch: `main`
- Build command: leave empty
- Deploy command: `npx cf deploy ./public`

Every push to `main` updates aaronthomaswrites.com automatically.

## Contact form

The form is not connected yet. After deploying the script, put its web app URL in `FORM_URL` in `public/index.html`.
