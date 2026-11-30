// End-to-end tests for the Caudilla site. Run on every project in playwright.config.js
// (desktop, laptop, tablet and three phones). `isMobile` below means the ≤860px layout.
const { test, expect } = require("@playwright/test");

const MOBILE_MAX = 860;
const isMobile = (page) => page.viewportSize().width <= MOBILE_MAX;

// Skip the one-time intro curtain everywhere except the dedicated intro test.
async function open(page, { intro = false } = {}) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  if (!intro) await page.addInitScript(() => { try { sessionStorage.setItem("introSeen", "1"); } catch {} });
  await page.goto("/");
  await expect(page.locator("#slides .slide").first()).toBeVisible();
  return errors;
}

// Click via the DOM when a fixed/animated layer would make a pointer click flaky;
// used only for elements whose own visibility is asserted first.
const header = (page) => (isMobile(page) ? page.locator(".hdr__m") : page.locator(".hdr__row--top"));
// Opens the assistant the way a user would; on ≤380px phones it lives in the Menú panel.
async function openChat(page) {
  const btn = page.locator("#hdr [data-open-chat]:visible").first();
  if (await btn.count()) return btn.click();
  await page.locator("#burger").click();
  await page.locator("#mnav [data-open-chat]").click();
}

test.describe("page load & health", () => {
  test("loads without JS errors, broken images or failed local requests", async ({ page }) => {
    const failed = [];
    page.on("response", (r) => { const u = new URL(r.url()); if (u.host === new URL(page.url() || "http://localhost:4173").host && r.status() >= 400 && !u.pathname.startsWith("/api/")) failed.push(`${r.status()} ${u.pathname}`); });
    const errors = await open(page);
    await expect(page).toHaveTitle(/Caudilla/);
    // scroll through the page so lazy images load
    const h = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < h; y += 700) { await page.evaluate((yy) => window.scrollTo(0, yy), y); await page.waitForTimeout(60); }
    await page.waitForLoadState("networkidle").catch(() => {});
    const broken = await page.$$eval("img", (imgs) => imgs.filter((i) => i.complete && i.getAttribute("src") && i.naturalWidth === 0).map((i) => i.getAttribute("src")));
    expect(broken, "broken images").toEqual([]);
    expect(failed, "failed requests").toEqual([]);
    expect(errors, "console / page errors").toEqual([]);
  });

  test("has SEO, social and structured data", async ({ page }) => {
    await open(page);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Caudilla/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /^https:\/\//);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https:\/\//);
    const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    expect(ld["@type"]).toBe("Restaurant");
    expect(page.locator("h1")).toHaveCount(1);
    const res = await page.request.get("/site.webmanifest");
    expect(res.ok()).toBeTruthy();
    // El Arriero in the tab title; every icon, the manifest icons and the link-preview image exist
    await expect(page).toHaveTitle(/El Arriero/);
    const icons = await page.$$eval('link[rel~="icon"], link[rel="apple-touch-icon"]', (ls) => ls.map((l) => l.getAttribute("href")));
    const manifest = await res.json();
    const og = new URL(await page.locator('meta[property="og:image"]').getAttribute("content")).pathname;
    for (const href of [...icons, ...manifest.icons.map((i) => i.src), og]) {
      const r = await page.request.get(href);
      expect(r.ok(), href).toBeTruthy();
      expect(r.headers()["content-type"], href).toMatch(/^image\//);
    }
  });

  test("intro curtain plays once then gets out of the way", async ({ page }) => {
    await open(page, { intro: true });
    await expect(page.locator("#intro")).toHaveClass(/gone/, { timeout: 10_000 });
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem("introSeen"))).toBe("1");
    await page.reload();
    await expect(page.locator("#intro")).toHaveClass(/gone/);
  });
});

test.describe("layout quality", () => {
  test("no horizontal overflow at this viewport", async ({ page }) => {
    await open(page);
    const h = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < h; y += 900) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, `horizontal overflow at scrollY=${y}`).toBeLessThanOrEqual(1);
    }
  });

  test("correct header for the device and tap targets are large enough", async ({ page }) => {
    await open(page);
    if (isMobile(page)) {
      await expect(page.locator("#burger")).toBeVisible();
      await expect(page.locator(".hdr__m .startbtn")).toBeVisible();
      await expect(page.locator(".hdr > .pill")).toBeHidden();
      for (const el of await page.locator(".hdr__m button:visible").all()) {
        const b = await el.boundingBox();
        expect(Math.min(b.width, b.height), "tap target ≥ 36px").toBeGreaterThanOrEqual(36);
      }
    } else {
      await expect(page.locator("#burger")).toBeHidden();
      await expect(page.locator(".hdr > .pill a").first()).toBeVisible();
    }
  });

  test("body text is readable (≥ 14px) and inputs don't trigger iOS zoom (≥ 16px)", async ({ page }) => {
    await open(page);
    const small = await page.$$eval("main p, main li", (els) => els.filter((e) => e.offsetParent && e.textContent.trim().length > 30 && parseFloat(getComputedStyle(e).fontSize) < 13).map((e) => e.textContent.trim().slice(0, 40)));
    expect(small).toEqual([]);
    if (isMobile(page)) {
      const tiny = await page.$$eval("input.field, select.field, #chatInput", (els) => els.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.id || e.className));
      expect(tiny, "form fields under 16px zoom on iOS").toEqual([]);
    }
  });
});

test.describe("navigation", () => {
  test("nav links jump to their sections", async ({ page }) => {
    await open(page);
    if (isMobile(page)) {
      await page.locator("#burger").click();
      await expect(page.locator("#mnav")).toHaveClass(/open/);
      await expect(page.locator("#burger")).toHaveAttribute("aria-expanded", "true");
      await page.locator('#mnav a[href="#carta"]').click();
      await expect(page.locator("#mnav")).not.toHaveClass(/open/);
    } else {
      await page.locator('.hdr > .pill a[href="#carta"]').click();
    }
    await expect(page.locator("#carta")).toBeInViewport({ ratio: 0.1 });
  });

  test("mobile menu closes with ✕ and returns focus", async ({ page }) => {
    test.skip(!isMobile(page), "mobile only");
    await open(page);
    await page.locator("#burger").click();
    await expect(page.locator("#mnavClose")).toBeFocused();
    await page.locator("#mnavClose").click();
    await expect(page.locator("#mnav")).not.toHaveClass(/open/);
    await expect(page.locator("#burger")).toBeFocused();
  });

  test("header turns solid after scrolling", async ({ page }) => {
    await open(page);
    await page.evaluate(() => window.scrollTo(0, 1600));
    await expect(page.locator("#hdr")).toHaveClass(/solid/);
  });
});

test.describe("hero carousel", () => {
  test("dots switch slides and only the active slide is interactive", async ({ page }) => {
    await open(page);
    const dots = page.locator("#dots button");
    expect(await dots.count()).toBeGreaterThan(1);
    await dots.nth(2).click();
    await expect(page.locator(".slide").nth(2)).toHaveClass(/is-active/);
    await expect(dots.nth(2)).toHaveAttribute("aria-selected", "true");
    expect(await page.locator(".slide").nth(0).getAttribute("inert")).not.toBeNull();
  });

  test("keyboard arrows move between slides", async ({ page }) => {
    await open(page);
    await page.locator("#dots button").first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(".slide").nth(1)).toHaveClass(/is-active/);
  });

  test("swipe changes the slide on touch devices", async ({ page }) => {
    test.skip(!page.context()._options.hasTouch, "touch only");
    await open(page);
    const box = await page.locator(".hero").boundingBox();
    const y = box.y + box.height / 2;
    await page.evaluate(({ x1, x2, y }) => {
      const el = document.querySelector(".hero");
      const t = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
      el.dispatchEvent(new TouchEvent("touchstart", { touches: [t(x1)], changedTouches: [t(x1)], bubbles: true }));
      el.dispatchEvent(new TouchEvent("touchmove", { touches: [t(x2)], changedTouches: [t(x2)], bubbles: true }));
      el.dispatchEvent(new TouchEvent("touchend", { touches: [], changedTouches: [t(x2)], bubbles: true }));
      el.dispatchEvent(new PointerEvent("pointerdown", { clientX: x1, clientY: y, pointerType: "touch", bubbles: true }));
      el.dispatchEvent(new PointerEvent("pointerup", { clientX: x2, clientY: y, pointerType: "touch", bubbles: true }));
    }, { x1: box.width * 0.8, x2: box.width * 0.15, y });
    await expect(page.locator(".slide.is-active")).not.toHaveAttribute("aria-label", /^1 de/);
  });
});

test.describe("menu & cart", () => {
  test("menu tabs switch categories and 'Ver los N' expands the list", async ({ page }) => {
    await open(page);
    await page.locator("#carta").scrollIntoViewIfNeeded();
    const tabs = page.locator("#tabs .tab");
    expect(await tabs.count()).toBeGreaterThan(2);
    const first = await page.locator("#mlist li").first().textContent();
    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect.poll(() => page.locator("#mlist li").first().textContent()).not.toBe(first);
    for (let i = 0; i < (await tabs.count()); i++) {
      await tabs.nth(i).click();
      if (await page.locator("#moreBtn.show").isVisible()) {
        await expect(page.locator("#mlist li").last()).toBeHidden();
        await page.locator("#moreBtn").click();
        await expect(page.locator("#mlist")).not.toHaveClass(/clip/);
        await expect(page.locator("#mlist li").last()).toBeVisible();
        break;
      }
    }
  });

  test("add items, change quantity, totals stay correct and persist on reload", async ({ page }) => {
    await open(page);
    await page.locator("#parrilla").scrollIntoViewIfNeeded();
    await page.locator("#cuts [data-add]").first().click();
    await expect(page.locator("#toast")).toHaveClass(/on/);
    await page.locator("#cuts [data-add]").nth(1).click();
    const badge = header(page).locator("[data-count]");
    await expect(badge).toHaveText("2");

    await header(page).locator("[data-open-cart]").click();
    const drawer = page.locator("#drawer");
    await expect(drawer).toHaveClass(/on/);
    await expect(drawer.locator("[data-close-cart]")).toBeFocused();
    const sum = async () => page.$$eval("#cartBody .price", (ps) => ps.reduce((a, p) => a + Number(p.textContent.replace(/[^\d]/g, "")), 0));
    const total = async () => Number((await page.locator("#cartTotal").textContent()).replace(/[^\d]/g, ""));
    expect(await total()).toBe(await sum());

    await drawer.locator('[data-d="1"]').first().click();
    await expect(badge).toHaveText("3");
    expect(await total()).toBe(await sum());

    await page.reload();
    await expect(header(page).locator("[data-count]")).toHaveText("3");

    await header(page).locator("[data-open-cart]").click();
    await page.locator('#drawer [data-d="-1"]').first().click();
    await page.locator('#drawer [data-d="-1"]').first().click();
    await expect(header(page).locator("[data-count]")).toHaveText("1");
    await page.keyboard.press("Escape");
    await page.locator("#scrim").click({ force: true, position: { x: 5, y: 200 } });
    await expect(drawer).not.toHaveClass(/on/);
  });

  test("empty cart: 'Continuar' disabled and empty state shown", async ({ page }) => {
    await open(page);
    await header(page).locator("[data-open-cart]").click();
    await expect(page.locator("#cartGo")).toBeDisabled();
    await expect(page.locator("#cartBody .empty")).toBeVisible();
  });

  test("signature rail scrolls with arrows (desktop) or touch (mobile)", async ({ page }) => {
    await open(page);
    await page.locator("#signatures").scrollIntoViewIfNeeded();
    const rail = page.locator("#sigRail");
    expect(await rail.locator(".scard").count()).toBeGreaterThan(2);
    const sl = () => rail.evaluate((r) => r.scrollLeft);
    if (await page.locator('[data-rail="1"]').isVisible()) {
      await page.locator('[data-rail="1"]').click();
      await expect.poll(sl).toBeGreaterThan(0);
    } else {
      await rail.evaluate((r) => r.scrollBy({ left: 300 }));
      await expect.poll(sl).toBeGreaterThan(0);
    }
  });
});

test.describe("WhatsApp funnel", () => {
  // Capture the WhatsApp URL instead of opening a new tab.
  async function stubOpen(page) {
    await page.evaluate(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); return null; }; });
  }

  test("reserva: 4 steps with validation, preview and WhatsApp hand-off", async ({ page }) => {
    await open(page);
    await stubOpen(page);
    await page.locator("#reservas").scrollIntoViewIfNeeded();
    await page.locator('.opt[data-intent="reserva"]').click();
    await expect(page.locator('.fstep[data-step="2"]')).toHaveClass(/on/);
    await page.locator('[data-guests] [data-g="4"]').click();
    await expect(page.locator('[data-guests] [data-g="4"]')).toHaveAttribute("aria-pressed", "true");
    await page.locator("#fNext").click();
    await expect(page.locator('.fstep[data-step="3"]')).toHaveClass(/on/);

    // validation
    await page.locator("#fNext").click();
    await expect(page.locator("#fmsg")).toContainText("nombre");
    await page.locator("#fName").fill("Ana Prueba");
    await page.locator("#fPhone").fill("12345");
    await page.locator("#fNext").click();
    await expect(page.locator("#fmsg")).toContainText("8 dígitos");
    await page.locator("#fPhone").fill("+591 712 34567");

    // pick a day that has slots
    const dates = await page.locator("#fDate option").all();
    for (const d of dates) {
      await page.locator("#fDate").selectOption(await d.getAttribute("value"));
      if (await page.locator('#fTime option[value]:not([value=""])').count()) break;
    }
    await page.locator("#fTime").selectOption({ index: 0 });
    await page.locator("#fNote").fill("Aniversario");
    expect(await page.locator("#fDate").evaluate((e) => getComputedStyle(e).backgroundRepeat), "dropdown arrow must not tile").toBe("no-repeat");
    await expect(page.locator("#aifab"), "assistant pill must not cover the funnel buttons").toHaveClass(/hide/);
    await expect(page.locator("#waPreview")).toContainText("Ana Prueba");

    await page.locator("#fNext").click();
    await expect(page.locator('.fstep[data-step="4"]')).toHaveClass(/on/);
    await expect(page.locator("[data-review]")).toContainText("4");
    await expect(page.locator("#fNext")).toHaveText(/WhatsApp/);
    await page.locator("#fNext").click();
    const url = await page.evaluate(() => window.__opened[0]);
    expect(url).toMatch(/^https:\/\/wa\.me\/59162244716\?text=/);
    const text = decodeURIComponent(url.split("text=")[1]);
    expect(text).toContain("Ana Prueba");
    expect(text).toContain("71234567");
    expect(text).toContain("Aniversario");
    await expect(page.locator(".success")).toBeVisible();

    // back button works from step 4 (fresh run)
  });

  test("pickup needs at least one dish; mini-menu search adds it", async ({ page }) => {
    await open(page);
    await page.locator("#reservas").scrollIntoViewIfNeeded();
    await page.locator('.opt[data-intent="pickup"]').click();
    await page.locator("#fNext").click();
    await expect(page.locator("#fmsg")).toContainText("al menos un plato");
    await page.locator("#miniQ").fill("asado");
    await expect(page.locator("#mini .mini__row").first()).toContainText(/asado/i);
    await page.locator("#mini [data-add]").first().click();
    await page.locator("#fNext").click();
    await expect(page.locator('.fstep[data-step="3"]')).toHaveClass(/on/);
    await page.locator("#fBack").click();
    await expect(page.locator('.fstep[data-step="2"]')).toHaveClass(/on/);
  });

  test("'¿Cómo te esperamos?' box starts the funnel at step 2", async ({ page }) => {
    await open(page);
    await page.locator("#orderbox").scrollIntoViewIfNeeded();
    await page.locator('#orderbox [data-svc="reserva"]').click();
    expect(await page.locator("#obWhen option").count()).toBeGreaterThan(0);
    await page.locator("#orderbox .ob-go").click();
    await expect(page.locator('.fstep[data-step="2"]')).toHaveClass(/on/);
    await expect(page.locator("#reservas")).toBeInViewport({ ratio: 0.1 });
  });

  test("'Reservar' CTA in the header goes to the funnel", async ({ page }) => {
    await open(page);
    if (isMobile(page)) await page.locator(".hdr__m [data-goto-funnel]").click();
    else await page.locator(".slide.is-active [data-goto-funnel]").first().click();
    await expect(page.locator("#reservas")).toBeInViewport({ ratio: 0.1 });
  });
});

test.describe("Caudil·IA assistant", () => {
  test("opens, greets with chips, closes with Escape", async ({ page }) => {
    await open(page);
    await openChat(page);
    const chat = page.locator("#chat");
    await expect(chat).toHaveClass(/on/);
    await expect(chat).toBeInViewport();
    await expect(page.locator("#chatLog .msg--bot").first()).toContainText(/Caudil·IA|Caudilla/);
    await expect(page.locator("#chatLog .qr button").first()).toBeVisible();
    await expect(page.locator("#chatInput")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(chat).not.toHaveClass(/on/);
  });

  test("without an API key it degrades gracefully", async ({ page }) => {
    test.skip(!!process.env.E2E_BASE_URL, "live deployment may have a key");
    await open(page);
    await openChat(page);
    await page.locator("#chatInput").fill("Hola");
    await page.locator("#chatInput").press("Enter");
    await expect(page.locator("#chatLog")).toContainText("Estoy terminando de prepararme");
    await expect(page.locator('#chatLog a[href="#reservas"]')).toBeVisible();
  });

  test("streams replies, cart updates and a WhatsApp order card (mocked API)", async ({ page }) => {
    await open(page);
    await page.route("**/api/caudilia", async (route) => {
      const body = JSON.parse(route.request().postData());
      expect(body.messages.at(-1)).toEqual({ role: "user", content: "Un asado de tira" });
      const id = await page.evaluate(() => Object.keys(window.CAUDILLA.catalog()).find((k) => /asado/.test(k)));
      const ev = [
        { type: "text", text: "¡Buenísimo! " }, { type: "text", text: "Te agrego un **asado de tira**." },
        { type: "cart", cart: { [id]: 1 } },
        { type: "order", title: "¡Pedido listo!", url: "https://wa.me/59162244716?text=hola" },
        { type: "order", title: "malicioso", url: "https://evil.example/x" },
      ];
      await route.fulfill({ status: 200, contentType: "application/x-ndjson", body: ev.map((e) => JSON.stringify(e)).join("\n") + "\n" });
    });
    await openChat(page);
    await expect(page.locator("#chat")).toHaveClass(/on/);
    await page.locator("#chatInput").fill("Un asado de tira");
    await page.locator("#chat .sendbtn").click();
    await expect(page.locator("#chatLog .msg--me").last()).toHaveText("Un asado de tira");
    await expect(page.locator("#chatLog")).toContainText("Te agrego un asado de tira");
    await expect(page.locator("#chatLog b", { hasText: "asado de tira" })).toBeVisible();
    await expect(page.locator("#chatLog .ccard").first()).toContainText("Total");
    await expect(page.locator('#chatLog a[href^="https://wa.me/"]')).toBeVisible();
    await expect(page.locator('#chatLog a[href*="evil.example"]')).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(header(page).locator("[data-count]")).toHaveText("1");
  });
});

test.describe("mobile bottom bar", () => {
  test("round bubbles appear after the hero: WhatsApp and Caudil·IA", async ({ page }) => {
    test.skip(page.viewportSize().width > 760, "phones only");
    await open(page);
    await expect(page.locator("#mbar")).toHaveClass(/hide/);
    await page.locator("#carta").scrollIntoViewIfNeeded();
    await expect(page.locator("#mbar")).not.toHaveClass(/hide/);
    await expect.poll(async () => { const b = await page.locator("#mbar").boundingBox(); return b.y + b.height; }, { message: "bar fully on screen" }).toBeLessThanOrEqual(page.viewportSize().height);
    for (const sel of ["#mbarWa", "#mbar .bub--ai"]) {
      const b = await page.locator(sel).boundingBox();
      expect(Math.abs(b.width - b.height), `${sel} is round`).toBeLessThan(2);
      expect(b.width).toBeLessThan(70);
    }
    await expect(page.locator("#mbarWa")).toHaveAttribute("href", /^https:\/\/wa\.me\/59162244716\?text=/);
    await page.locator("#mbar .bub--ai").click();
    await expect(page.locator("#chat")).toHaveClass(/on/);
  });
});

test.describe("info & accessibility", () => {
  test("opening hours, live status, phone and WhatsApp links are wired", async ({ page }) => {
    await open(page);
    await expect(page.locator("#hours li")).toHaveCount(await page.evaluate(() => window.CAUDILLA.hoursText.length));
    await expect(page.locator("#hours li.today")).toHaveCount(1);
    await expect(page.locator("[data-clock]")).not.toContainText("…");
    for (const a of await page.locator("a[data-wa]").all()) await expect(a).toHaveAttribute("href", /^https:\/\/wa\.me\/59162244716/);
    await expect(page.locator("a[data-maps]")).toHaveAttribute("href", /^https:\/\//);
    await expect(page.locator('a[href="tel:+59162244716"]').first()).toBeAttached();
    for (const a of await page.locator('a[target="_blank"]').all()) await expect(a).toHaveAttribute("rel", /noopener/);
  });

  test("images have alt text, buttons have names, skip link works", async ({ page }) => {
    await open(page);
    expect(await page.$$eval("img:not([alt])", (x) => x.map((i) => i.src))).toEqual([]);
    const unnamed = await page.$$eval("button", (bs) => bs.filter((b) => !(b.getAttribute("aria-label") || b.textContent.trim() || b.title)).map((b) => b.outerHTML.slice(0, 80)));
    expect(unnamed).toEqual([]);
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
  });

  test("every photo loads, and signature dishes are not hidden under the card text", async ({ page }) => {
    const broken = [];
    page.on("response", (r) => { if (r.request().resourceType() === "image" && r.status() >= 400) broken.push(r.url()); });
    await open(page);
    // force lazy images to load, then check each decoded
    await page.$$eval("img[loading=lazy]", (xs) => xs.forEach((i) => (i.loading = "eager")));
    await page.waitForFunction(() => [...document.images].filter((i) => i.getAttribute("src")).every((i) => i.complete), null, { timeout: 15_000 });
    const unloaded = await page.$$eval("img", (xs) => xs.filter((i) => i.getAttribute("src") && !i.naturalWidth).map((i) => i.src));
    expect(unloaded).toEqual([]);
    expect(broken).toEqual([]);
    // signature photos sit above the text block, never behind it
    const cards = await page.$$eval("#sigRail .scard", (cs) => cs.filter((c) => c.querySelector("img:not(.scard__horse)")).map((c) => {
      const ph = c.querySelector("img:not(.scard__horse)").getBoundingClientRect(), tx = c.querySelector(".scard__n").getBoundingClientRect();
      return { name: c.querySelector(".scard__n").textContent, ok: ph.height >= 40 && tx.top >= ph.bottom - 1 };
    }));
    expect(cards.length).toBeGreaterThanOrEqual(5);
    expect(cards.filter((c) => !c.ok).map((c) => c.name)).toEqual([]);
    // nothing outside the swipe rows pokes past the screen edge (after scrolling, so slide-in reveals have settled)
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += 500) await page.evaluate((v) => scrollTo(0, v), y);
    await page.waitForTimeout(1600);
    const spill = await page.$$eval("img", (xs) => xs.filter((i) => !i.closest("#nightTrack, #sigRail, .slides, .intro, .peek, .chat, .mnav, .drawer")).filter((i) => {
      const r = i.getBoundingClientRect(); return r.width && (r.left < -2 || r.right > innerWidth + 2);
    }).map((i) => i.src));
    expect(spill).toEqual([]);
    if ((page.viewportSize() || {}).width <= 760) {
      // phones: every gallery card fits on screen, and the hero dish is not under the title
      const wide = await page.$$eval("#nightTrack .shot", (xs) => xs.filter((x) => x.getBoundingClientRect().width > innerWidth - 16).length);
      expect(wide).toBe(0);
      await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(400);
      const gap = await page.evaluate(() => {
        const s = document.querySelector(".slide.is-active"), ph = s.querySelector(".slide__photo").getBoundingClientRect();
        return s.querySelector(".kicker").getBoundingClientRect().top - (ph.top + ph.height * 0.6);
      });
      expect(gap).toBeGreaterThan(0);
    }
  });

  test("reduced motion: content is visible with no intro", async ({ browser }, info) => {
    const ctx = await browser.newContext({ ...info.project.use, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto("/");
    await expect(page.locator("#intro")).toHaveClass(/gone/);
    await page.locator("#visita").scrollIntoViewIfNeeded();
    await expect(page.locator("#visita .reveal").first()).toBeVisible();
    expect(await page.locator("#visita .reveal").first().evaluate((e) => getComputedStyle(e).opacity)).toBe("1");
    await ctx.close();
  });
});
