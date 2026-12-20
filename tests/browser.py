from playwright.sync_api import expect, sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    page = b.new_page(viewport={"width": 1280, "height": 950})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(4000)
    page.goto("http://127.0.0.1:3000/")
    expect(page.locator("#title")).to_contain_text("墨墨")
    page.screenshot(path="atelier.png")
    page.click("#play")
    expect(page.locator("#state")).to_have_text("播放中")
    for preset, name in [
        ("放鬆閱讀", "奶糖"),
        ("夜間學習", "栗子"),
        ("深度專注", "墨墨"),
    ]:
        page.get_by_text(preset).click()
        expect(page.locator("#title")).to_contain_text(name)
    bar = page.locator("#progression select").first
    bar.select_option("Em7")
    page.click("#solo")
    expect(page.locator("#solo")).to_have_attribute("aria-pressed", "true")
    page.fill("textarea", "鼓聲少一點，雨聲大一點")
    page.click("#update")
    expect(page.locator("#drums")).to_have_value("12")
    expect(page.locator("#rain")).to_have_value("62")
    expect(page.locator("#bass")).to_have_value("43")
    page.click("#mode")
    page.click("#start")
    expect(page.locator("#clock")).to_have_text("04:59")
    page.click("#start")
    page.click("#reset")
    expect(page.locator("#clock")).to_have_text("05:00")
    page.select_option("#engine", "ai")
    if not page.request.get("http://127.0.0.1:3000/api/health").json()["ai"]:
        page.click("#update")
        expect(page.locator("#message")).to_contain_text("尚未配置")
    page.select_option("#engine", "demo")
    page.click("#save")
    page.click("#play")
    expect(page.locator("#state")).to_have_text("待播放")
    page.set_viewport_size({"width": 360, "height": 800})
    page.reload()
    expect(page.locator("#rain")).to_have_value("62")
    expect(bar).to_have_value("Em7")
    expect(page.locator("#solo")).to_have_attribute("aria-pressed", "true")
    page.click("#solo")
    page.get_by_text("夜間學習").click()
    expect(page.locator("#title")).to_contain_text("栗子")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors, errors
    print("Browser checks OK")
    b.close()
