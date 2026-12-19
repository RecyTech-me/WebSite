# RecyTech landing page

Public website for RecyTech, a Swiss student-run nonprofit making refurbished computers affordable.

**Website:** https://recytech.me · **Shop:** https://shop.recytech.me

## Run locally

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. The site uses plain HTML, CSS and JavaScript, with no build step or runtime dependencies.

## Project structure

- `index.html` — landing page, French copy and inline SVG icons.
- `styles/site.css` and `scripts/site.js` — page layout and interactions.
- `images/` and `fonts/` — local images and fonts.
- `documents/` — public statutes and links to authenticated association documents.
- `errordocs/` — hosting error pages.
- `.htaccess` — response headers and document access rules.
- `tests/` — browser checks and document-publication checks.

Code identifiers, comments and documentation use English. Visitor-facing content uses French. Workshop and hero illustrations are generated images. Product photos and team portraits are existing RecyTech assets.

Product cards are generated from the public shop API, including names, images, categories, prices and links. Only published, in-stock products with a valid price and shop URL are displayed. If the API is unavailable or the catalog is empty, visitors see a direct link to the shop. The sales figures and team details are maintained in `index.html`.

## Checks

```sh
python3 -m unittest discover -s tests
npm ci
npx playwright install chromium
npm test
```

## Deployment

Push to `main` to publish through the FTP Deployment workflow. The workflow can also be started manually. Configure the repository secrets `FTP_SERVER`, `FTP_USERNAME` and `FTP_PASSWORD`. Deployment verifies the FTPS endpoint and certificate, then synchronizes changed files.

The `legacy-site` branch preserves the website before the rebranding. The initial encrypted hosting backup is retained separately in the workspace backups directory. Routine deployments do not create a full backup.

Only statutes are public PDFs. Committee and general-meeting documents are hosted by the shop behind authentication. Preserve the redirects and access restrictions in `.htaccess` when changing the hosting configuration.
