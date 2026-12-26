# The pictures of the skins in Settings

`shoot.cjs` opens the dev server, fills an empty database with made-up projects, photographs the dashboard of every skin by day and by
night, and writes eight small WebP files into `src/assets/skins`. The app never runs it.

Shoot them again when a dashboard has changed so much that its picture no longer looks like it, or when a skin is added:

```bash
npm run dev
```

```bash
node art/skins/shoot.cjs
```

It needs [Playwright](https://playwright.dev) with Chromium, which is not a dependency of the app. It takes ten seconds. The first argument is the
address of the dev server, if it is not `http://localhost:1420/`. `src/test/acceptance.test.ts` fails when a skin has no picture.
