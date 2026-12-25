// Offline rendering benchmark. Run from the repository root with playwright-core
// installed, CHROME pointing to Chromium and DUCK_ART to the unpacked native
// base/assets/duck/assets directory. Optional argument: reference game.js.
// e.g. CHROME=/usr/bin/chromium DUCK_ART=native node tests/duck-dense-base.cjs
// Virtual HQ level 25 uses existing max-level art. Synthetic compact layout:
// 150 buildings (7 custom towers), 400 walls, 7 active jobs, 300 attackers.
// Times are JS + canvas submission p50/p95 in ms, not device display FPS.
const fs = require("fs"),
  { chromium } = require("playwright-core");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ["--no-sandbox", "--disable-gpu"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 844, height: 390 },
      deviceScaleFactor: 2,
    });
    const art = (process.env.DUCK_ART || "native") + "/";
    const base = "features/duck-base/";
    const missing = new Set();
    page.on("pageerror", (e) => console.error(e.message.slice(0, 110)));
    await page.route("**/*", (r) => {
      let f = new URL(r.request().url()).pathname.slice(1);
      if (f === "game.js")
        return r.fulfill({
          contentType: "text/javascript",
          body: fs
            .readFileSync(process.argv[2] || base + f, "utf8")
            .replace("\nboot();", "\n//boot();"),
        });
      if (f === "transition.js") return r.fulfill({ body: "" });
      if (fs.existsSync(base + f) && f) return r.fulfill({ path: base + f });
      if (f.startsWith("assets/") && fs.existsSync(art + f.slice(7)))
        return r.fulfill({ path: art + f.slice(7) });
      if (f.startsWith("assets/")) missing.add(f.slice(7));
      return r.abort();
    });
    await page.goto("http://localhost/index.html");
    console.log(
      await page.evaluate(() => {
        D = migrateSave(newGame());
        D.tut = 99;
        D.builders = 7;
        D.buildings = [];
        screen = "home";
        quality = "high";
        tuneSceneResolution();
        fit();
        let seed = 23;
        Math.random = () =>
          (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        let clock = 2000000000000;
        now = () => clock;
        window.stepClock = () => {
          clock += 50;
        };
        let add = (k, x, y, lv = 15) => {
          let b = { id: D.next++, x, y, k, lv };
          D.buildings.push(b);
          return b;
        };
        let x0 = Math.floor(MAP / 2) - 22,
          y0 = x0 + 7;
        for (let i = 0; i < 150; i++) {
          let b = add(
            !i
              ? "hq"
              : i >= 138 && i <= 144
                ? "slingshot"
                : [
                    "barracks",
                    "honeyjar",
                    "slingshot",
                    "camp",
                    "honeypump",
                    "boxtower",
                  ][i % 6],
            x0 + (i % 15) * 3,
            y0 + Math.floor(i / 15) * 3,
            i ? 15 : 25,
          );
          if (i >= 138 && i <= 144) b.kit = [0, 0, 1 + (i % 4), 2, 3];
          if (i >= 10 && i < 17)
            b.up = { until: clock + 300000, from: clock, lv: 15 };
        }
        for (let i = 0; i < 400; i++)
          add(
            "wall",
            x0 + (i % 50) - 2,
            y0 + (i < 200 ? -4 : 26) + Math.floor(i / 50),
          );
        if (
          D.buildings.length !== 550 ||
          D.buildings.filter((b) => b.kit).length !== 7 ||
          D.buildings.filter((b) => b.up).length !== 7 ||
          hqLv() !== 25
        )
          throw Error("invalid fixture");
        cam.s = 15;
        cam.x = 0;
        cam.y = -MAP * H * ISO * cam.s;
        window.home = () => {
          screen = "home";
          R = null;
          crowdedRaid = false;
          tuneSceneResolution();
          fit();
          colonelTick(0.033);
          draw(0.033);
        };
        window.battle = () => {
          screen = "raid";
          startRaid(1, {
            buildings: D.buildings,
            army: { fork: 200, sling: 105 },
            seed: 123,
            cats: [],
            heroes: {},
            loot: { honey: 0, veggie: 0, syrup: 0 },
            startedAt: clock,
            localDeadline: clock + 300000,
            specVersion: 1,
          });
          for (let i = 0; i < 300; i++) {
            let t = {
              side: "duck",
              kind: i % 3 ? "fork" : "sling",
              hp: 200,
              max: 200,
              lv: 1,
              dir: 2,
              x: x0 + (i % 45) + 0.2,
              y: y0 + 34.1 + Math.floor(i / 45) * 0.45,
              born: clock - 2000,
              cool: 0.2,
              commandId: i,
            };
            R.troops.push(t);
          }
          R.started = true;
          R.deployed = 300;
          crowdedRaid = true;
          tuneSceneResolution();
          fit();
        };
        home();
        battle();
        advanceRaid(0.05);
        draw(0.033);
        return [MAP, cam, view, Object.keys(IMG).length];
      }),
    );
    await page.evaluate(() =>
      Promise.all(Object.values(IMG).map((i) => i.decode().catch(() => {}))),
    );
    console.log([...missing].filter((x) => /webp/.test(x)).join(" "));
    await page.evaluate(() => {
      home();
      for (let i = 0; i < 20; i++) {
        last += 33;
        draw(0.033);
      }
    });
    await page.evaluate(() =>
      Promise.all(Object.values(IMG).map((i) => i.decode().catch(() => {}))),
    );
    if (process.env.PREVIEW)
      fs.writeFileSync(
        process.env.PREVIEW + ".jpg",
        Buffer.from(
          await page.evaluate(
            () => canvas.toDataURL("image/jpeg", 0.93).split(",")[1],
          ),
          "base64",
        ),
      );
    console.log(
      await page.evaluate(() => {
        let results = {},
          count = 0,
          orig = ctx.drawImage.bind(ctx);
        ctx.drawImage = (...a) => {
          count++;
          orig(...a);
        };
        function test(k, n, fn) {
          let ms = [],
            calls = [],
            p = (x, q) => x.sort((a, b) => a - b)[Math.floor(x.length * q)];
          for (let i = 0; i < n; i++) {
            stepClock();
            last += 50;
            count = 0;
            let t = performance.now();
            fn(i);
            ms.push(performance.now() - t);
            calls.push(count);
          }
          results[k] = [
            p(ms, 0.5).toFixed(2),
            p(ms, 0.95).toFixed(2),
            p(calls, 0.5),
          ];
        }
        home();
        test("warm", 30, () => draw(0.033));
        test("home", 100, () => {
          colonelTick(0.033);
          draw(0.033);
        });
        results.homeDpr = view.dpr;
        const x = cam.x;
        gesture = { cx: x, cy: cam.y };
        test("pan", 90, (i) => {
          cam.x = x + Math.sin(i / 15) * 300;
          drawMovingCamera(last, 0.016, null);
        });
        cam.x = x;
        cameraFrame = gesture = null;
        battle();
        if (R.troops.length !== 300) throw Error("invalid troop count");
        let sim = [],
          shots = 0,
          fx = 0,
          hash = 0;
        test("raid", 120, () => {
          let t = performance.now();
          advanceRaid(0.05);
          sim.push(performance.now() - t);
          shots = Math.max(shots, R.shots.length);
          fx = Math.max(fx, R.fx.length);
          draw(0.033);
          for (const u of R.troops)
            hash =
              (Math.imul(hash, 31) +
                Math.round((u.x * 1000 + u.y + u.hp) * 1e5)) |
              0;
        });
        sim.sort((a, b) => a - b);
        results.sim = [sim[60], sim[114]];
        if (!shots || !fx) throw Error("missing battle effects");
        results.peaks = [shots, fx];
        results.hash = hash;
        return [
          results,
          view.dpr,
          wallStrips.size,
          R.troops.length,
          R.shots.length,
          R.fx.length,
          R.pct,
        ];
      }),
    );
    if (process.env.PREVIEW)
      fs.writeFileSync(
        process.env.PREVIEW + "raid.jpg",
        Buffer.from(
          await page.evaluate(
            () => canvas.toDataURL("image/jpeg", 0.93).split(",")[1],
          ),
          "base64",
        ),
      );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 580));
  process.exitCode = 1;
});
