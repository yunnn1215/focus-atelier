from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    page = b.new_page()
    page.goto("http://127.0.0.1:3000/api/health")
    page.evaluate("""async()=>{
    const {Player}=await import('/audio.js')
    const player=window.player=new Player()
    player.set(await (await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:'深度專注'})})).json())
    await player.start()
    window.meter=player.ctx.createAnalyser()
    player.bus.master.connect(meter)
    window.peak=()=>{let a=new Float32Array(2048);meter.getFloatTimeDomainData(a);return Math.max(...a)}
    }""")
    page.wait_for_timeout(700)
    level = page.evaluate("peak()")
    assert level > 0.001, level
    page.evaluate("player.stop()")
    page.wait_for_timeout(350)
    assert page.evaluate("peak()") < 0.001
    print("Audio peak", level, "then silence")
    b.close()
