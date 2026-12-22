import { fireEvent, render, screen } from "@testing-library/react"
import { expect, test, vi } from "vitest"
import { getGlassMaps } from "../src/glassMaps"
import { buildDisplacementMap } from "../src/maps"
import { GlassCard } from "@/registry/glass/glass-card"
import { GlassDialog, GlassDialogContent, GlassDialogTitle, GlassDialogTrigger } from "@/registry/glass/glass-dialog"
import { GlassSegmentedControl } from "@/registry/glass/glass-segmented-control"
import { GlassSlider } from "@/registry/glass/glass-slider"
import { GlassSwitch } from "@/registry/glass/glass-switch"
import { GlassTabBar } from "@/registry/glass/glass-tab-bar"

test("a dialog opened from a card is real glass, and takes on the card's dark theme", async () => {
  render(
    <div data-theme="dark">
      <GlassCard>
        <GlassDialog>
          <GlassDialogTrigger>Open</GlassDialogTrigger>
          <GlassDialogContent>
            <GlassDialogTitle>Title</GlassDialogTitle>
          </GlassDialogContent>
        </GlassDialog>
      </GlassCard>
    </div>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Open" }))
  const dialog = await screen.findByRole("dialog", { name: "Title" })
  expect(dialog.className).toContain("glass-regular")
  expect(dialog.className).not.toContain("glass-inset")
  expect(dialog.closest('[data-theme="dark"]')).not.toBeNull()
})

test("disabled controls are left out of a form", () => {
  render(
    <form data-testid="form">
      <GlassSwitch aria-label="a" name="switch" defaultChecked disabled />
      <GlassSlider aria-label="b" name="slider" disabled />
      <GlassSegmentedControl aria-label="c" name="segment" disabled items={[{ value: "a", label: "A" }]} />
    </form>,
  )
  expect([...new FormData(screen.getByTestId("form") as HTMLFormElement).keys()]).toEqual([])
})

test("a segmented control keeps a tab stop when its value is disabled or unknown", () => {
  const items = [{ value: "a", label: "A", disabled: true }, { value: "b", label: "B" }, { value: "c", label: "C" }]
  const stops = () => screen.getAllByRole("radio").filter((radio) => radio.tabIndex === 0).map((radio) => radio.textContent)
  const { rerender } = render(<GlassSegmentedControl aria-label="Pick" value="a" items={items} />)
  expect(stops()).toEqual(["B"])
  rerender(<GlassSegmentedControl aria-label="Pick" value="unknown" items={items} />)
  expect(stops()).toEqual(["B"])
  rerender(<GlassSegmentedControl aria-label="Pick" value="c" items={items} />)
  expect(stops()).toEqual(["C"])
})

test("letting go far from a switch cancels it", () => {
  const onCheckedChange = vi.fn()
  render(<GlassSwitch aria-label="Wi-Fi" onCheckedChange={onCheckedChange} />)
  const control = screen.getByRole("switch")
  fireEvent.pointerDown(control, { pointerId: 1, button: 0 })
  fireEvent.pointerUp(control, { pointerId: 1, button: 0, clientX: 900, clientY: 900 })
  fireEvent.click(control, { detail: 1 })
  expect(onCheckedChange).not.toHaveBeenCalled()
})

test("a press the app cancels does not toggle a switch", () => {
  const onCheckedChange = vi.fn()
  render(<GlassSwitch aria-label="Wi-Fi" onPointerDown={(event) => event.preventDefault()} onCheckedChange={onCheckedChange} />)
  const control = screen.getByRole("switch")
  fireEvent.pointerDown(control, { pointerId: 1, button: 0 })
  fireEvent.pointerUp(control, { pointerId: 1, button: 0 })
  fireEvent.click(control, { detail: 1 })
  expect(onCheckedChange).not.toHaveBeenCalled()
})

test("the switch and slider pass on pointer handlers", () => {
  const handlers = () => ({ onPointerDown: vi.fn(), onPointerMove: vi.fn(), onPointerUp: vi.fn(), onPointerCancel: vi.fn() })
  const forSwitch = handlers()
  const forSlider = handlers()
  render(<GlassSwitch aria-label="a" {...forSwitch} />)
  render(<GlassSlider aria-label="b" {...forSlider} />)
  for (const [role, calls] of [["switch", forSwitch], ["slider", forSlider]] as const) {
    const control = screen.getByRole(role)
    fireEvent.pointerDown(control)
    fireEvent.pointerMove(control)
    fireEvent.pointerUp(control)
    fireEvent.pointerCancel(control)
    for (const [name, handler] of Object.entries(calls)) expect(handler, `${role} ${name}`).toHaveBeenCalledOnce()
  }
})

test("slider steps count from a fractional minimum and survive tiny steps", () => {
  const onValueChange = vi.fn()
  const { rerender } = render(<GlassSlider key="a" aria-label="s" min={0.5} max={5.5} step={1} onValueChange={onValueChange} />)
  fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" })
  expect(onValueChange).toHaveBeenLastCalledWith(1.5)
  rerender(<GlassSlider key="b" aria-label="s" min={0} max={1e-6} step={1e-7} onValueChange={onValueChange} />)
  fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" })
  expect(onValueChange).toHaveBeenLastCalledWith(1e-7)
})

test("the tab bar stays on its value when the parent refuses a change", () => {
  render(<GlassTabBar aria-label="t" value="a" onValueChange={() => {}} items={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />)
  fireEvent.click(screen.getByRole("tab", { name: "B" }), { detail: 0 })
  expect(screen.getByRole("tab", { name: "A" }).getAttribute("aria-selected")).toBe("true")
})

test("a router can take over tab bar links, but not a click that opens a new tab", () => {
  const onNavigate = vi.fn()
  render(<GlassTabBar aria-label="t" value="a" onNavigate={onNavigate} items={[{ value: "a", label: "A", href: "#a" }, { value: "b", label: "B", href: "#b" }]} />)
  const link = screen.getByRole("link", { name: "B" })
  fireEvent.click(link, { detail: 0, metaKey: true })
  expect(onNavigate).not.toHaveBeenCalled()
  fireEvent.click(link, { detail: 0 })
  expect(onNavigate).toHaveBeenCalledExactlyOnceWith("#b")
})

test("maps in use survive a flood of new sizes", () => {
  const optics = { bezel: 4, thickness: 6, ior: 1.5, profile: "squircle" } as const
  const get = (width: number) => getGlassMaps({ width, height: 40, radius: 8 }, optics, -135)
  const kept = get(1000)
  for (let width = 1001; width < 1100; width++) {
    get(width)
    get(1000)
  }
  expect(get(1000)).toBe(kept)
  expect(vi.mocked(buildDisplacementMap).mock.calls.filter(([shape]) => shape.width === 1000)).toHaveLength(1)
})
