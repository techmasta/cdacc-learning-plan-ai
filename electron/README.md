# CDACC Learning Plan AI — Desktop App

This folder contains the Electron wrapper that packages the CDACC Learning Plan AI web app as a native Windows desktop application.

## How it works

The desktop app opens the live web app (`https://cdacc-learning-plan-ai.replit.app`) inside a native Electron window. All functionality — AI generation, document downloads, approval workflow — works exactly as in the browser. An internet connection is required.

## Local development

```bash
cd electron
npm install
npm start
```

## Building the Windows installer locally

```bash
cd electron
npm install
npm run dist
```

The `.exe` installer will be in `electron/release/`.

## Automated builds via GitHub Actions

Every push to `main` triggers the `build-electron.yml` workflow, which:

1. Installs Node.js 20 on a Windows runner
2. Runs `electron-builder` to produce a signed NSIS `.exe` installer
3. Uploads it as a build artifact (available for 30 days)

To publish a versioned release with the `.exe` attached:

```bash
git tag v1.0.0
git push origin v1.0.0
```

GitHub Actions will automatically create a Release and attach the installer.

## Updating the target URL

If you deploy to a custom domain, update `APP_URL` in `electron/main.js`.
