/* The small pictures of the skins in Settings: the dashboard of each, by day and by night. See README.md. */
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const URL = process.argv[2] ?? "http://localhost:1420/";
const OUT = path.join(__dirname, "../../src/assets/skins");
const SKINS = ["louvre", "kyoto", "paris", "vietnam"];
/** twice as wide as the widest place they stand in */
const WIDTH = 480;
/** Vietnam has its picture beside the words only in a wider window. */
const tall = (skin) => (skin === "vietnam" ? 900 : 750);

/** Made-up projects, so a picture never shows somebody's own. */
async function fill(page) {
  await page.evaluate(async () => {
    const repo = await import("/src/db/repo.ts");
    const app = window.__app.getState();
    const db = app.db;
    const day = (n, h = 9) => {
      const d = new Date();
      d.setDate(d.getDate() + n);
      d.setHours(h, 0, 0, 0);
      return d;
    };
    const work = [
      ["Finance", "#2f6fb5", 21, [["Valuation", 100, 8], ["Capital structure", 70, 6], ["Mock exam", 20, 5]]],
      ["Statistics", "#b0593a", 30, [["Panel data", 100, 6], ["Problem set", 45, 7], ["Paper", 0, 9]]],
      ["Strategy", "#43915f", 14, [["Articles", 100, 4], ["Memo", 80, 5], ["Slides", 30, 4]]],
      ["Case practice", "#7d5fb0", 40, [["Market sizing", 60, 6], ["Mental maths", 25, 4]]],
      ["Reading group", "#c89a2e", 50, [["Basics", 35, 5], ["Notes", 0, 3]]],
    ];
    for (const [name, color, due, tasks] of work) {
      const p = await repo.createNode(db, { parent_id: null, name });
      await repo.updateNode(db, p.id, { color, deadline: day(due).toISOString().slice(0, 10) });
      for (const [task, pct, est] of tasks) {
        const n = await repo.createNode(db, { parent_id: p.id, name: task, est_effort: est });
        if (pct) await repo.setPct(db, n.id, pct);
        for (let i = 0; i < pct / 20; i++) {
          const start = day(-(i * 3 + 1), 9 + i);
          await repo.insertSession(db, {
            node_id: n.id, cycle_id: null, mode: "single", planned_seconds: 3600, actual_seconds: 3600, started_at: start.toISOString(), ended_at: new Date(+start + 36e5).toISOString(), ended_reason: "completed", note: null, source: "timer",
          });
        }
      }
    }
    await app.reload();
  });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  await Promise.all(
    SKINS.map(async (skin) => {
      const page = await browser.newPage({ viewport: { width: 1.6 * tall(skin), height: tall(skin) } });
      await page.goto(URL);
      await page.waitForFunction(() => window.__app?.getState().db);
      await fill(page);
      for (const theme of ["light", "dark"]) {
        await page.evaluate(
          async ([skin, theme]) => {
            const app = window.__app.getState();
            await app.updateSetting("skin", skin);
            await app.updateSetting("theme", theme);
            app.setView("dashboard");
          },
          [skin, theme],
        );
        await page.waitForTimeout(1500);
        const shot = (await page.screenshot()).toString("base64");
        // the browser shrinks it and writes the WebP, so nothing else has to be installed
        const small = await page.evaluate(
          async ([png, width]) => {
            const img = new Image();
            img.src = `data:image/png;base64,${png}`;
            await img.decode();
            const c = document.createElement("canvas");
            c.width = width;
            c.height = Math.round((img.height * width) / img.width);
            const g = c.getContext("2d");
            g.imageSmoothingQuality = "high";
            g.drawImage(img, 0, 0, c.width, c.height);
            return c.toDataURL("image/webp", 0.8).split(",")[1];
          },
          [shot, WIDTH],
        );
        const file = path.join(OUT, `${skin}-${theme === "light" ? "day" : "night"}.webp`);
        fs.writeFileSync(file, Buffer.from(small, "base64"));
        console.log(path.basename(file), fs.statSync(file).size);
      }
    }),
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
