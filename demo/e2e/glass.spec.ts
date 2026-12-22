import { type Locator, expect, test } from "@playwright/test"

// What jsdom cannot show: layout, the cascade, real pointers and scrolling.

test.beforeEach(async ({ page }) => {
  await page.goto("/e2e/")
  await expect(page.getByRole("slider", { name: "Refused slider" })).toBeVisible()
})

const box = async (locator: Locator) => (await locator.boundingBox())!

/** The glass surface must cover the visible panel, also after scrolling. */
async function expectSurfaceStaysPut(panel: Locator) {
  const content = panel.locator(":scope > .lg__content")
  await content.evaluate((element) => element.scrollTo(0, 400))
  expect(await content.evaluate((element) => element.scrollTop)).toBeGreaterThan(300)
  const surface = await box(panel.locator(":scope > .lg__tint"))
  const visible = await box(panel)
  expect(Math.abs(surface.y - visible.y)).toBeLessThan(1)
  expect(Math.abs(surface.height - visible.height)).toBeLessThan(1)
}

test("utilities win over the engine's placement and shadow", async ({ page }) => {
  await expect(page.getByTestId("utilities")).toHaveCSS("position", "absolute")
  await expect(page.getByTestId("utilities")).toHaveCSS("box-shadow", /^(none|(rgba\(0, 0, 0, 0\) 0px 0px 0px 0px(, )?)+)$/)
})

test("invalid optics still render glass", async ({ page }) => {
  await expect(page.getByTestId("invalid").locator("filter")).toHaveCount(1)
})

test("a label toggles its switch once, and so does the switch itself", async ({ page }) => {
  const control = page.getByRole("switch")
  await page.getByText("Labelled").click({ position: { x: 5, y: 8 } })
  await expect(control).toHaveAttribute("aria-checked", "true")
  await control.click()
  await expect(control).toHaveAttribute("aria-checked", "false")
  await control.focus()
  await page.keyboard.press("Space")
  await expect(control).toHaveAttribute("aria-checked", "true")
})

test("controls return to a value the parent did not change", async ({ page }) => {
  const slider = page.getByRole("slider", { name: "Refused slider" })
  const track = await box(slider)
  await page.mouse.move(track.x + track.width / 2, track.y + 14)
  await page.mouse.down()
  await page.mouse.move(track.x + track.width - 20, track.y + 14, { steps: 5 })
  await page.mouse.up()
  await expect.poll(async () => Math.abs((await box(slider.locator(".glass-slider__fill"))).width - track.width / 2)).toBeLessThan(1)

  const segments = page.locator(".glass-segmented", { has: page.getByRole("radiogroup", { name: "Refused segments" }) })
  await segments.getByRole("radio", { name: "Gamma" }).click({ force: true })
  await page.waitForTimeout(100)
  await expect.poll(() => segments.locator(".glass-segmented__pill").evaluate((pill) => (pill as HTMLElement).style.transform)).toBe("translate(2px, 2px)")
})

test("a segment picked during a resize lands inside the control", async ({ page }) => {
  const segments = page.locator(".glass-segmented", { has: page.getByRole("radiogroup", { name: "Resized segments" }) })
  await segments.getByRole("radio", { name: "Gamma" }).click({ force: true })
  await expect.poll(async () => (await box(segments)).width).toBe(250)
  await page.waitForTimeout(1500)
  const pill = await box(segments.locator(".glass-segmented__pill"))
  const control = await box(segments)
  expect(pill.x + pill.width).toBeCloseTo(control.x + control.width - 2, 0)
})

test("a router can follow tab bar links without a page load", async ({ page }) => {
  await page.getByRole("link", { name: "Beta" }).click({ force: true })
  await expect(page.getByRole("link", { name: "Beta" })).toHaveAttribute("aria-current", "page")
  await page.waitForTimeout(1000)
  expect(new URL(page.url()).hash).toBe("")
})

test("a dialog from a card has its own backdrop and keeps its surface while scrolling", async ({ page }) => {
  await page.getByRole("button", { name: "Open dialog" }).click()
  const dialog = page.getByRole("dialog")
  await page.waitForTimeout(400)
  await expect(dialog).toHaveCSS("backdrop-filter", /blur/)
  const visible = await box(dialog)
  expect(visible.y + visible.height).toBeLessThanOrEqual(page.viewportSize()!.height)
  await expectSurfaceStaysPut(dialog)
})

test("a menu follows its dark container and keeps its surface while scrolling", async ({ page }) => {
  await page.getByRole("button", { name: "Open menu" }).click()
  const menu = page.getByRole("menu")
  await page.waitForTimeout(800)
  await expect(menu).toHaveCSS("color", "rgb(250, 250, 252)")
  await expectSurfaceStaysPut(menu)
})

test.describe("touch", () => {
  test.use({ hasTouch: true })

  test("scrolling the page from a slider leaves its value alone", async ({ page }) => {
    const slider = page.getByRole("slider", { name: "Touched slider" })
    const track = await box(slider)
    const x = track.x + track.width * 0.8
    const y = track.y + 14
    const cdp = await page.context().newCDPSession(page)
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] })
    for (let i = 1; i <= 12; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - i * 15 }] })
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50)
    await expect(slider).toHaveAttribute("aria-valuenow", "10")
    await expect(page.getByTestId("commits")).toHaveText("")
  })

  test("a tap toggles a switch once", async ({ page }) => {
    await page.getByRole("switch").tap()
    await page.waitForTimeout(600)
    await expect(page.getByRole("switch")).toHaveAttribute("aria-checked", "true")
  })
})
