"""Exercise packaged WebView content with a local host double, without real billing."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "app/build/generated"
ORIGIN = "https://appassets.androidplatform.net/assets/"
HOST = """
window.NovaCloud = {
  hasAccount: () => false, accountInfo: () => '{}', available: () => true,
  warAvailable: () => false, load() {}
};
window.NovaAds = { bannerLayoutAllowed() {}, privacyRequired: () => false };
window.DuckHost = {
  openPlayerPanel(entry) { parent.duckBeginPanel(entry); parent.duckLoadPanel(entry, 1); },
  panelLoaded(generation, ok) { parent.panelReady = ok; },
  backToDucks() { parent.panelReady = false; parent.duckClosePanel(); }
};
localStorage.setItem('novaLanguage', 'th');
"""


def serve(route):
    path = urlsplit(route.request.url).path.removeprefix("/assets/")
    if not route.request.url.startswith(ORIGIN):
        route.abort()
        return
    file = ROOT / ("duckAssets" if path.startswith("duck/") else "gameAssets") / path
    if file.is_file():
        route.fulfill(path=str(file))
    else:
        route.abort()


def check(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", serve)
    page.add_init_script(HOST)
    page.goto(ORIGIN + "duck/index.html")
    page.locator("#base-name").fill("ฐานทดสอบ")
    page.locator("#base-name-form button").click()
    page.evaluate("""D.tut='done'; D.ground=0; writeSave(); closeSheet(); hud();
                     window.baseBefore=D; window.canvasBefore=document.querySelector('canvas');
                     cam.x+=26; window.cameraBefore=[cam.x,cam.y,cam.s];""")
    assert page.locator('#duck-services,#duck-checkin').count() == 0
    for entry in ("shop", "checkin", "wallet", "account", "shop"):
        page.locator("#btn-sound").click()
        page.locator(f'[data-service="{entry}"]').click()
        page.wait_for_function("window.panelReady === true")
        frame = page.frame_locator("#duck-service-layer iframe")
        frame.locator(".novaHead360").wait_for()
        if entry == "wallet":
            frame.locator(".wallet412").wait_for()
            assert frame.locator(".daily-card340,.promo425,.store348").count() == 0
        if entry == "shop":
            assert frame.locator(".daily-card340,.wallet412").count() == 0
            assert frame.locator(".duck-pack-art").count() == 6
        if entry == "checkin":
            assert frame.locator(".daily-day340").count() == 7
            assert frame.locator(".store348,.promo425").count() == 0
        frame.locator(".novaHead360 .window-close243").click()
        page.wait_for_function("!window.duckViewingPanel")
        assert page.url == ORIGIN + "duck/index.html"
        assert page.evaluate("""baseBefore===D && canvasBefore===document.querySelector('canvas')
                               && cameraBefore.every((n,i)=>n===[cam.x,cam.y,cam.s][i])""")
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN"))
        for size in [(873, 402), (667, 320)]:
            check(browser, *size)
        browser.close()
    print("Duck services retained the base, canvas and camera across repeated visits.")
