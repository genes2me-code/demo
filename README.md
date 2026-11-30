# Choroo demo

Static, multi-page furniture storefront demo. Product and cart interactions run
in the browser; this demo does not process orders or payments.

## Run locally

Requires Node.js 22 or later.

```sh
npm start
```

Open http://127.0.0.1:5173.

## GitHub Pages

For the first deployment, set the repository's Pages source to **GitHub Actions**
under **Settings → Pages → Build and deployment**.

Pushing to `main` builds the site and deploys it to
https://genes2me-code.github.io/demo/. The workflow builds pages with the
`/demo` base path so links and assets work from the project-site URL.
