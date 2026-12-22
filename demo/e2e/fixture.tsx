import { type CSSProperties, StrictMode, useState } from "react"
import { createRoot } from "react-dom/client"
import "@vepando/liquid-glass-react/style.css"
import "@/registry/glass/glass-tokens.css"
import "./fixture.css"
import { LiquidGlass } from "@vepando/liquid-glass-react"
import { GlassButton } from "@/registry/glass/glass-button"
import { GlassCard } from "@/registry/glass/glass-card"
import { GlassDialog, GlassDialogContent, GlassDialogTitle, GlassDialogTrigger } from "@/registry/glass/glass-dialog"
import { GlassMenu, GlassMenuContent, GlassMenuItem, GlassMenuTrigger } from "@/registry/glass/glass-menu"
import { GlassSegmentedControl } from "@/registry/glass/glass-segmented-control"
import { GlassSlider } from "@/registry/glass/glass-slider"
import { GlassSwitch } from "@/registry/glass/glass-switch"
import { GlassTabBar } from "@/registry/glass/glass-tab-bar"

const items = [{ value: "a", label: "Alpha" }, { value: "b", label: "Beta" }, { value: "c", label: "Gamma" }]
const rows = Array.from({ length: 60 }, (_, i) => `Row ${i}`)

export function Fixture() {
  const [width, setWidth] = useState(400)
  const [commits, setCommits] = useState<number[]>([])
  const [route, setRoute] = useState("a")
  return (
    <main style={{ minHeight: 2400, padding: 40, background: "repeating-linear-gradient(45deg, #111 0 14px, #fff 14px 28px)" }}>
      <LiquidGlass data-testid="utilities" variant="clear" className="absolute shadow-none">glass</LiquidGlass>
      <LiquidGlass data-testid="invalid" ior={0} style={{ "--lg-thickness": "-1px", width: 100, height: 40 } as CSSProperties}>glass</LiquidGlass>
      <div style={{ width: 500, padding: 20, background: "#fff" }}>
        <GlassSlider aria-label="Refused slider" value={50} onValueChange={() => {}} />
        <GlassSegmentedControl aria-label="Refused segments" value="a" onValueChange={() => {}} items={items} />
        <label>
          Labelled <GlassSwitch />
        </label>
        <div style={{ width }}>
          <GlassSegmentedControl aria-label="Resized segments" style={{ width: "100%" }} items={items} onValueChange={() => setTimeout(() => setWidth(250), 80)} />
        </div>
        <GlassSlider aria-label="Touched slider" defaultValue={10} onValueCommit={(value) => setCommits((all) => [...all, value])} />
        <output data-testid="commits">{commits.join()}</output>
        <GlassTabBar aria-label="Routes" value={route} onNavigate={(href) => setRoute(href.slice(1))} items={items.map((item) => ({ ...item, href: `#${item.value}` }))} />
      </div>
      <GlassCard>
        <GlassDialog>
          <GlassDialogTrigger render={<GlassButton />}>Open dialog</GlassDialogTrigger>
          <GlassDialogContent>
            <GlassDialogTitle>Long dialog</GlassDialogTitle>
            {rows.map((row) => <p key={row}>{row}</p>)}
          </GlassDialogContent>
        </GlassDialog>
      </GlassCard>
      <div data-theme="dark">
        <GlassMenu>
          <GlassMenuTrigger render={<GlassButton />}>Open menu</GlassMenuTrigger>
          <GlassMenuContent>{rows.map((row) => <GlassMenuItem key={row}>{row}</GlassMenuItem>)}</GlassMenuContent>
        </GlassMenu>
      </div>
    </main>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Fixture />
  </StrictMode>,
)
