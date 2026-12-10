# Email Signature Generator

A small page that builds the code.store email signature. Fill in your name and position, then copy the signature into your email client.

Live page: https://code-store-platform.github.io/email-signature-generator/

## How it works

The page is plain HTML, CSS and JavaScript — there is nothing to install or build. To try it locally, open `index.html` in a browser.

| File | What it holds |
| --- | --- |
| `index.html` | The form, the preview and the instructions |
| `styles.css` | Styles of the page (not of the signature) |
| `signature.js` | The signature itself and the checks on the form values |
| `app.js` | Page behaviour: live preview, field errors, copy, reset |
| `favicon.png` | The browser tab icon, taken from code.store |

## Publishing

The page is served by GitHub Pages from the `main` branch. Push to `main` and the live page updates within a couple of minutes; a browser may show the old version a little longer because of caching.

## Common changes

- **Default social links** — the `value` of each link field in `index.html`.
- **Logo, colours, icons, website link** — the constants at the top of `signature.js`.
- **A new social network** — add it to `SOCIAL_NETWORKS` in `signature.js` and add a field with the same `id` to `index.html`.

The signature is written for email clients, not browsers: tables for layout, inline styles, image sizes as attributes. After changing it, paste the result into Gmail and Outlook to check how it looks there.

The signature loads its images from the web (the logo from the code.store CDN, the icons from icons8), so those links must stay available for signatures that are already in use.
