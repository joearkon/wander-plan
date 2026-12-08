"""Run against the unified local server with python tests/portal_check.py --base-url URL."""
import argparse
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import sync_playwright


def check(base_url):
    errors = []
    routes = {"tokyo3": "/tokyo3", "shanghai": "/", "otaru": "/otaru", "tokyo": "/tokyo"}
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 1280, "height": 720}, device_scale_factor=0.75)
        page.set_default_timeout(120000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)

        for suffix in ["", "?scene=1&preset=watercity&tod=day"]:
            page.goto(base_url + "/tokyo3" + suffix, wait_until="commit")
            page.wait_for_function("window.Tokyo3?.state.ready && document.querySelector('#loader').hidden")
            assert page.locator("#loader").evaluate("""el => {
                const style = getComputedStyle(el);
                return style.opacity === '0' && style.pointerEvents === 'none';
            }""")
            assert page.evaluate("SkylinePortal.CITIES.filter(c => c.available).length") == 4
            assert page.evaluate("SkylinePortal.CITIES.filter(c => c.id === 'tokyo3').length") == 1
            if suffix:
                assert page.evaluate("Tokyo3.state.preset") == "watercity"
                continue
            assert page.locator(".sp-wp-list").evaluate("el => getComputedStyle(el).flexDirection") == "row"
            page.locator(".sp-wp-card.current").click()
            assert page.locator("#intro").is_hidden()
            for width, height in [(1280, 720), (1440, 900)]:
                page.set_viewport_size({"width": width, "height": height})
                page.wait_for_function("""() => document.querySelector('#camera-panel').getBoundingClientRect().bottom
                    <= document.querySelector('#sp-music-player').getBoundingClientRect().top""")

        assert not errors, errors
        for city in ("shanghai", "otaru", "tokyo"):
            for source, destination in [("tokyo3", city), (city, "tokyo3")]:
                pill = page.locator(f'.sp-dest-pill[data-destination="{destination}"]')
                pill.dispatch_event("mouseenter")
                page.locator("#sp-capsule-btn").dispatch_event("click")
                page.locator("#sp-warp-skip").dispatch_event("click")
                page.wait_for_url(lambda url: urlparse(url).path == routes[destination]
                                  and parse_qs(urlparse(url).query).get("from") == [source],
                                  wait_until="commit")
                print(f"{source} -> {destination} OK")
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", default="http://127.0.0.1:8786")
    check(parser.parse_args().base_url.rstrip("/"))
