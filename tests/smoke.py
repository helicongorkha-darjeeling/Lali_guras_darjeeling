"""Smoke tests for the Lali Guras site. Run: python3 -m pytest tests/smoke.py -q"""
import functools
import http.server
import os
import socketserver
import threading

import pytest
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEL = "tel:+917478028706"
WA = "https://wa.me/917478028706"
MAPS = ("https://www.google.com/maps/search/?api=1&query=Lali+Guras+Darjeeling"
        "&query_place_id=ChIJP0nNmPUv5DkRRXEYFforGbI")
GL_ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
NO_WEBGL = """
const g = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (type, ...a) {
  return /webgl/.test(type) ? null : g.call(this, type, ...a);
};
"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@pytest.fixture(scope="session")
def base_url():
    handler = functools.partial(QuietHandler, directory=ROOT)
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{httpd.server_address[1]}"
    httpd.shutdown()


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch(args=GL_ARGS)
        yield b
        b.close()


_open_contexts = []


@pytest.fixture(autouse=True)
def close_pages():
    """Each test's pages run live 3D scenes: close them so later tests aren't slowed down."""
    yield
    while _open_contexts:
        _open_contexts.pop().close()


def open_page(browser, base_url, width=1280, height=800, init_script=None, block=None, routes=None, **ctx):
    """Open the site; external requests get an empty 204 so tests stay offline."""
    context = browser.new_context(viewport={"width": width, "height": height}, **ctx)
    _open_contexts.append(context)
    if init_script:
        context.add_init_script(init_script)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)

    def router(route):
        url = route.request.url
        if block and block in url:
            return route.fulfill(status=404, body="")
        for part, body in (routes or {}).items():
            if part in url:
                return route.fulfill(status=200, body=body, content_type="application/javascript")
        if url.startswith(base_url):
            return route.continue_()
        return route.fulfill(status=204, body="")

    page.route("**/*", router)
    page.goto(base_url + "/", wait_until="load")
    page.wait_for_function("document.documentElement.dataset.ready === '1'", timeout=20000)
    return page, errors


def real_errors(errors, allow=()):
    return [e for e in errors if not any(a in e for a in allow)]


# ---------- Task 1: shell, content, sections ----------

def test_links_and_content(browser, base_url):
    page, errors = open_page(browser, base_url)
    assert page.title().startswith("Lali Guras")
    assert page.locator("a[data-link=tel]").first.get_attribute("href") == TEL
    assert page.locator("a[data-link=wa]").first.get_attribute("href").startswith(WA)
    assert page.locator("a[data-link=maps]").first.get_attribute("href") == MAPS
    assert page.locator("#gallery").is_hidden()
    assert page.locator(".menu-item").count() >= 20
    assert page.locator(".menu-empty").is_hidden()
    assert page.locator(".facts li").count() == 3
    assert page.locator(".idea-card").count() == 6
    text = page.evaluate("document.body.innerText.toLowerCase() + ' ' + document.title.toLowerCase()")
    assert "open late" not in text and "open till late" not in text
    assert real_errors(errors) == []


def test_menu_empty_state(browser, base_url):
    page, errors = open_page(browser, base_url)
    page.evaluate("import('/js/app.js').then(m => m.renderMenu(document.querySelector('#menu-list'), []))")
    page.wait_for_function("!document.querySelector('.menu-empty').hidden")
    assert page.locator(".menu-empty").is_visible()
    assert page.locator("#menu-list").is_hidden()
    assert real_errors(errors) == []


def test_item_without_price_has_no_leader(browser, base_url):
    page, errors = open_page(browser, base_url)
    page.evaluate("""async () => { const m = await import('/js/app.js');
      m.renderMenu(document.querySelector('#menu-list'), [{category: 'Drinks', items: [{name: 'Coffee'}]}]); }""")
    assert page.locator("#menu-list .menu-item").count() == 1
    assert page.locator("#menu-list .menu-leader").count() == 0
    assert page.locator("#menu-list .menu-price").count() == 0
    assert real_errors(errors) == []


def test_narrow_phone(browser, base_url):
    page, errors = open_page(browser, base_url, width=320, height=640, is_mobile=True, has_touch=True)
    assert page.evaluate("document.documentElement.scrollWidth") <= 320
    heights = page.eval_on_selector_all(".btn", "els => els.filter(e => e.offsetParent).map(e => e.getBoundingClientRect().height)")
    assert heights and min(heights) >= 44
    assert real_errors(errors) == []


def test_long_menu_wraps(browser, base_url):
    page, errors = open_page(browser, base_url, width=320, height=640, is_mobile=True)
    page.evaluate("""async () => {
      const m = await import('/js/app.js');
      m.renderMenu(document.querySelector('#menu-list'), [{category: 'Soups', items: [
        {name: 'Extra-large spicy chicken thukpa with handmade noodles and greens', price: '₹1,240'},
        {name: 'Veg momo', price: '₹90', veg: true}]}]);
    }""")
    right = page.eval_on_selector_all(".menu-price", "els => Math.max(...els.map(e => e.getBoundingClientRect().right))")
    assert right <= 320
    assert page.evaluate("document.documentElement.scrollWidth") <= 320
    assert page.locator(".menu-empty").is_hidden()
    assert real_errors(errors) == []


# ---------- Task 2: hero scene ----------

def canvas_pixels(page, api, selector):
    """Render one still frame and read the canvas itself (not the overlays on top of it)."""
    import base64, io
    from PIL import Image
    url = page.evaluate(f"""() => {{ const a = window.{api}; a.stop(); a.renderAt(4);
        return document.querySelector('{selector}').toDataURL('image/png'); }}""")
    return Image.open(io.BytesIO(base64.b64decode(url.split(",", 1)[1]))).convert("RGB")


def spread_and_warmth(im):
    from PIL import ImageStat
    sd = ImageStat.Stat(im.convert("L")).stddev[0]
    px = im.resize((200, 120)).tobytes()
    warm = sum(1 for i in range(0, len(px), 3) if px[i] > 200 and px[i + 1] > 120 and px[i + 2] < 120)
    return sd, warm


def test_hero_renders(browser, base_url):
    page, errors = open_page(browser, base_url)
    page.wait_for_function("window.__hero && window.__hero.ready", timeout=30000)
    assert page.evaluate("document.documentElement.classList.contains('webgl-on')")
    sd, warm = spread_and_warmth(canvas_pixels(page, "__hero", "#hero-canvas"))
    assert sd > 12
    assert warm >= 3
    assert real_errors(errors) == []


def test_no_webgl_fallback(browser, base_url):
    page, errors = open_page(browser, base_url, init_script=NO_WEBGL)
    assert page.evaluate("document.documentElement.classList.contains('no-webgl')")
    assert page.locator(".hero-fallback").is_visible()
    assert page.eval_on_selector_all(".room-stage", "els => els.length === 3 && els.every(e => !e.offsetParent)")
    assert real_errors(errors) == []


def test_three_load_failure(browser, base_url):
    page, errors = open_page(browser, base_url, block="/vendor/three")
    assert page.evaluate("document.documentElement.classList.contains('no-webgl')")
    assert page.locator(".hero-fallback").is_visible()
    assert real_errors(errors, allow=("404", "Failed to load")) == []


def test_reduced_motion(browser, base_url):
    page, errors = open_page(browser, base_url, reduced_motion="reduce")
    page.wait_for_function("window.__hero && window.__hero.ready", timeout=30000)
    page.wait_for_timeout(400)
    assert page.evaluate("window.__hero.loopRunning") is False
    assert real_errors(errors) == []


# ---------- Task 3: the new-look room ----------

def test_room_focus(browser, base_url):
    page, errors = open_page(browser, base_url)
    page.locator("#new-look").scroll_into_view_if_needed()
    page.wait_for_function("window.__room && window.__room.ready", timeout=30000)
    page.locator(".idea-card").nth(2).click()
    page.wait_for_function("window.__room.focusIndex === 2", timeout=5000)
    assert page.locator(".idea-card").nth(2).get_attribute("aria-pressed") == "true"
    sd, _ = spread_and_warmth(canvas_pixels(page, "__room", "#room-canvas"))
    assert sd > 12
    assert real_errors(errors) == []


def test_idea_picked_before_room_loads(browser, base_url):
    page, errors = open_page(browser, base_url)
    page.evaluate("import('/js/app.js').then(m => m.selectIdea(4))")
    page.locator("#new-look").scroll_into_view_if_needed()
    page.wait_for_function("window.__room && window.__room.ready", timeout=30000)
    page.wait_for_function("window.__room.focusIndex === 4", timeout=5000)
    assert real_errors(errors) == []


# ---------- Review fix: budget phones ----------

LOW_END = "Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 });"


def test_low_end_phone_runs_at_30fps(browser, base_url):
    page, errors = open_page(browser, base_url, width=240, height=160, init_script=LOW_END)
    page.wait_for_function("window.__hero && window.__hero.loopRunning", timeout=30000)
    f0 = page.evaluate("window.__hero.frames")
    page.wait_for_timeout(1500)
    rendered = page.evaluate("window.__hero.frames") - f0
    assert 0 < rendered <= 52
    assert real_errors(errors) == []


# ---------- Homestay and café in 3D ----------

def is_purple(im):
    px = im.resize((120, 70)).tobytes()
    return sum(1 for i in range(0, len(px), 3) if px[i + 2] > 140 and px[i + 2] > px[i] + 25 and px[i] > px[i + 1] + 10)


def test_rooms_section_in_3d(browser, base_url):
    page, errors = open_page(browser, base_url)
    assert page.locator("a[data-link=waRoom]").count() == 0           # no booking button
    assert page.locator(".room-tab").count() == 5
    assert page.locator(".topnav a[href='#rooms']").count() == 1
    page.locator("#rooms").scroll_into_view_if_needed()
    page.wait_for_function("window.__rooms && window.__rooms.ready", timeout=30000)
    page.locator(".room-tab").nth(1).click()
    page.wait_for_function("window.__rooms.current === 'blue'", timeout=5000)
    assert page.locator(".room-tab").nth(1).get_attribute("aria-pressed") == "true"
    sd, _ = spread_and_warmth(canvas_pixels(page, "__rooms", "#rooms-canvas"))
    assert sd > 12
    assert page.locator("#room-cards").is_hidden()                     # drawings only without 3D
    assert real_errors(errors) == []


def test_cafe_in_3d(browser, base_url):
    page, errors = open_page(browser, base_url)
    page.locator("#welcome").scroll_into_view_if_needed()
    page.wait_for_function("window.__cafe && window.__cafe.ready", timeout=30000)
    assert page.evaluate("window.__cafe.current") == "cafe"
    im = canvas_pixels(page, "__cafe", "#cafe-canvas")
    assert spread_and_warmth(im)[0] > 12
    assert is_purple(im) > 40                                          # his purple walls
    assert real_errors(errors) == []


def test_no_webgl_shows_room_drawings(browser, base_url):
    page, errors = open_page(browser, base_url, init_script=NO_WEBGL)
    assert page.locator("#room-cards").is_visible()
    assert page.locator("#room-cards .room-card svg").count() == 4
    assert page.locator(".room-tabs").is_hidden()
    assert real_errors(errors) == []


def test_room_photo_replaces_drawing(browser, base_url):
    page, errors = open_page(browser, base_url, init_script=NO_WEBGL)
    page.evaluate("""async () => { const m = await import('/js/app.js');
      m.renderRooms(document.querySelector('#room-cards'), [{ name: 'Pink room', note: 'x', wall: '#E86AA0', photo: 'img/favicon.svg' }]); }""")
    assert page.locator("#room-cards .room-card").count() == 1
    assert page.locator("#room-cards .room-card img").count() == 1
    assert page.locator("#room-cards .room-card svg").count() == 0
    assert real_errors(errors) == []


# ---------- His real photos, shown through Google's own photo service ----------

GOOGLE_STUB = """
window.google = { maps: { importLibrary: async () => ({ Place: class {
  constructor(o) { this.id = o.id; }
  async fetchFields() { this.photos = [
    { getURI: () => 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22/>', authorAttributions: [{ displayName: 'Neha Pradhan', uri: 'https://maps.google.com/maps/contrib/1' }] },
    { getURI: () => 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22/>', authorAttributions: [{ displayName: 'Avik Roy', uri: 'https://maps.google.com/maps/contrib/2' }] },
  ]; }
} }) } };
window.__gmReady && window.__gmReady();
"""


def test_google_photos_show_with_credit(browser, base_url):
    page, errors = open_page(browser, base_url, routes={"maps.googleapis.com": GOOGLE_STUB})
    n = page.evaluate("import('/js/app.js').then(m => m.loadGooglePhotos(document.querySelector('#google-photos'), { key: 'TEST', placeId: 'X' }))")
    assert n == 2
    assert page.locator("#google-photos img").count() == 2
    assert page.locator("#google-photos figcaption a").first.inner_text() == "Neha Pradhan"
    assert page.locator("#gallery").is_visible()
    assert page.locator(".google-credit").is_visible()
    assert real_errors(errors) == []


def test_no_key_means_no_google_gallery(browser, base_url):
    page, errors = open_page(browser, base_url)
    page.locator("#story").scroll_into_view_if_needed()
    page.wait_for_timeout(500)
    assert page.evaluate("typeof window.google") == "undefined"
    assert page.locator("#gallery").is_hidden()
    assert real_errors(errors) == []
