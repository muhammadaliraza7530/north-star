import { useEffect, useMemo, useState } from "react";
import { Calculator, MessageCircle, X } from "lucide-react";
import { site } from "@/lib/site-data";
import { cn } from "@/lib/utils";

type Category = "residential" | "commercial";
type ResidentialScopeId = "grey" | "finishing";
type CommercialScopeId = "grey" | "finishing" | "mep" | "furnishing";

interface ResidentialPlotPreset {
  label: string;
  area: number;
  grey: number;
  finishing: number;
}

interface CommercialPlotPreset {
  label: string;
  plotAreaMin: number;
  plotAreaMax: number;
  groundFloorAreaMin: number;
  groundFloorAreaMax: number;
  grey: number;
  finishing: number;
  mep: number;
  furnishing: number;
}

const RESIDENTIAL_SCOPES: { id: ResidentialScopeId; label: string }[] = [
  { id: "grey", label: "Grey Structure" },
  { id: "finishing", label: "Finishing" },
];

const COMMERCIAL_SCOPES: { id: CommercialScopeId; label: string }[] = [
  { id: "grey", label: "Grey Structure" },
  { id: "finishing", label: "Finishing" },
  { id: "mep", label: "MEP / HVAC / FP" },
  { id: "furnishing", label: "Furnishing" },
];

const GREY_RATE_RANGE = { min: 3200, max: 3500 } as const;
const FINISHING_RATE_RANGE = { min: 6600, max: 7000 } as const;

const RESIDENTIAL_PRESETS: ResidentialPlotPreset[] = [
  { label: "3.5 Marla", area: 1430, grey: 3400, finishing: 6800 },
  { label: "5 Marla", area: 1900, grey: 3400, finishing: 6800 },
  { label: "7 Marla", area: 2450, grey: 3450, finishing: 6900 },
  { label: "10 Marla", area: 2900, grey: 3500, finishing: 7000 },
  { label: "12 Marla", area: 3500, grey: 3350, finishing: 6800 },
  { label: "1 Kanal", area: 5000, grey: 3200, finishing: 6600 },
  { label: "2 Kanal", area: 7800, grey: 3200, finishing: 6600 },
];

const COMMERCIAL_PRESETS: CommercialPlotPreset[] = [
  {
    label: "3 Marla",
    plotAreaMin: 675,
    plotAreaMax: 816,
    groundFloorAreaMin: 575,
    groundFloorAreaMax: 735,
    grey: 3200,
    finishing: 6600,
    mep: 4500,
    furnishing: 4000,
  },
  {
    label: "5 Marla",
    plotAreaMin: 1125,
    plotAreaMax: 1360,
    groundFloorAreaMin: 900,
    groundFloorAreaMax: 1150,
    grey: 3200,
    finishing: 6600,
    mep: 4500,
    furnishing: 4000,
  },
  {
    label: "7 Marla",
    plotAreaMin: 1575,
    plotAreaMax: 1900,
    groundFloorAreaMin: 1180,
    groundFloorAreaMax: 1520,
    grey: 3350,
    finishing: 6800,
    mep: 4800,
    furnishing: 4000,
  },
  {
    label: "10 Marla",
    plotAreaMin: 2250,
    plotAreaMax: 2722,
    groundFloorAreaMin: 1575,
    groundFloorAreaMax: 2040,
    grey: 3400,
    finishing: 6900,
    mep: 4800,
    furnishing: 4000,
  },
  {
    label: "1 Kanal",
    plotAreaMin: 4500,
    plotAreaMax: 5445,
    groundFloorAreaMin: 2925,
    groundFloorAreaMax: 3800,
    grey: 3500,
    finishing: 7000,
    mep: 4800,
    furnishing: 4500,
  },
  {
    label: "2 Kanal",
    plotAreaMin: 9000,
    plotAreaMax: 10800,
    groundFloorAreaMin: 4950,
    groundFloorAreaMax: 6500,
    grey: 3500,
    finishing: 7000,
    mep: 4800,
    furnishing: 4500,
  },
];

const OPEN_CALCULATOR_EVENT = "northstar:open-cost-calculator";

export function openCostCalculator() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_CALCULATOR_EVENT));
  }
}

function formatPKR(amount: number): string {
  return `PKR ${Math.round(amount).toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;
}

function getScopeRange(id: CommercialScopeId, fallbackRate: number) {
  if (id === "grey") return GREY_RATE_RANGE;
  if (id === "finishing") return FINISHING_RATE_RANGE;
  return { min: fallbackRate, max: fallbackRate };
}

function calculateResidential(
  preset: ResidentialPlotPreset,
  selectedScopes: ResidentialScopeId[],
  areaInput: number,
) {
  const safeArea = Number.isFinite(areaInput) ? Math.max(areaInput, 0) : 0;
  const lines = RESIDENTIAL_SCOPES.filter((s) => selectedScopes.includes(s.id)).map((scope) => {
    const rate = preset[scope.id];
    const range = getScopeRange(scope.id, rate);
    return {
      label: scope.label,
      rate,
      minRate: range.min,
      maxRate: range.max,
      area: safeArea,
      amount: safeArea * rate,
      minAmount: safeArea * range.min,
      maxAmount: safeArea * range.max,
    };
  });
  return {
    lines,
    total: lines.reduce((sum, line) => sum + line.amount, 0),
    minTotal: lines.reduce((sum, line) => sum + line.minAmount, 0),
    maxTotal: lines.reduce((sum, line) => sum + line.maxAmount, 0),
    totalArea: safeArea,
  };
}

function calculateCommercial(
  preset: CommercialPlotPreset,
  floorAreaInput: number,
  floorsInput: number,
  selectedScopes: CommercialScopeId[],
) {
  const safeFloors = Math.max(1, Math.round(floorsInput || 1));
  const safeFloorArea = Number.isFinite(floorAreaInput) ? Math.max(floorAreaInput, 0) : 0;
  const totalArea = safeFloorArea * safeFloors;
  const lines = COMMERCIAL_SCOPES.filter((s) => selectedScopes.includes(s.id)).map((scope) => {
    const rate = preset[scope.id];
    const range = getScopeRange(scope.id, rate);
    return {
      label: scope.label,
      rate,
      minRate: range.min,
      maxRate: range.max,
      area: totalArea,
      amount: totalArea * rate,
      minAmount: totalArea * range.min,
      maxAmount: totalArea * range.max,
    };
  });
  return {
    lines,
    total: lines.reduce((sum, line) => sum + line.amount, 0),
    minTotal: lines.reduce((sum, line) => sum + line.minAmount, 0),
    maxTotal: lines.reduce((sum, line) => sum + line.maxAmount, 0),
    totalArea,
  };
}

function toggleCommercialScope(
  list: CommercialScopeId[],
  item: CommercialScopeId,
): CommercialScopeId[] {
  if (item === "grey" || item === "finishing") {
    const other: CommercialScopeId = item === "grey" ? "finishing" : "grey";
    const withoutOther = list.filter((x) => x !== other);
    if (withoutOther.includes(item)) {
      return withoutOther.length > 1 ? withoutOther.filter((x) => x !== item) : withoutOther;
    }
    return [item, ...withoutOther];
  }
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function CostCalculatorTrigger({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Open construction cost calculator"
      title="Construction Cost Calculator"
      className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-primary bg-primary text-primary-foreground shadow-[0_10px_30px_-8px_color-mix(in_oklab,var(--primary)_70%,transparent)] transition-transform hover:scale-105"
    >
      <Calculator className="h-6 w-6" />
    </button>
  );
}

export function CostCalculatorDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [category, setCategory] = useState<Category>("residential");
  const [resIdx, setResIdx] = useState(3);
  const [comIdx, setComIdx] = useState(3);
  const [customResArea, setCustomResArea] = useState<number | null>(null);
  const [customComFloorArea, setCustomComFloorArea] = useState<number | null>(null);
  const [floors, setFloors] = useState(1);
  const [resScopes, setResScopes] = useState<ResidentialScopeId[]>(["finishing"]);
  const [comScopes, setComScopes] = useState<CommercialScopeId[]>(["finishing"]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const selectedRes = RESIDENTIAL_PRESETS[resIdx] ?? RESIDENTIAL_PRESETS[3]!;
  const selectedCom = COMMERCIAL_PRESETS[comIdx] ?? COMMERCIAL_PRESETS[3]!;

  const activeResArea = customResArea ?? selectedRes.area;
  const activeComFloorArea = customComFloorArea ?? selectedCom.groundFloorAreaMax;

  const { lines, total, minTotal, maxTotal, totalArea } = useMemo(
    () =>
      category === "residential"
        ? calculateResidential(selectedRes, resScopes, activeResArea)
        : calculateCommercial(selectedCom, activeComFloorArea, floors, comScopes),
    [
      category,
      selectedRes,
      resScopes,
      activeResArea,
      selectedCom,
      activeComFloorArea,
      floors,
      comScopes,
    ],
  );

  if (!open) return null;

  const plotLabel = category === "residential" ? selectedRes.label : selectedCom.label;
  const waNumber = site.phoneTel.replace(/^\+/, "");
  const waText = `Assalam-o-Alaikum! I used the ${site.short} cost calculator.\n\nCategory: ${
    category === "residential" ? "Residential" : "Commercial"
  }\nPlot size: ${plotLabel}\n${
    category === "residential"
      ? `Covered area: ${totalArea.toLocaleString()} Sq.ft`
      : `Single floor covered area: ${activeComFloorArea.toLocaleString()} Sq.ft\nFloors: ${floors}\nTotal covered area: ${totalArea.toLocaleString()} Sq.ft`
  }\n\n${lines
    .map((l) => `${l.label}: ${l.area.toLocaleString()} x ${l.rate} = ${formatPKR(l.amount)}`)
    .join("\n")}\n\nGrand total: ${formatPKR(total)}\n\nPlease share an exact quote.`;

  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(waText)}`;

  const optionBtnClass = (active: boolean) =>
    cn(
      "rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors",
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border bg-background/40 text-foreground hover:border-primary/50",
    );

  const labelClass = "text-[0.65rem] font-bold uppercase tracking-[0.2em] text-muted-foreground";

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-end p-4 sm:p-6">
      <button
        type="button"
        aria-label="Close calculator"
        onClick={onClose}
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Construction cost calculator"
        className="relative flex max-h-[85vh] w-full max-w-sm flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border p-5">
          <div>
            <p className="font-display text-base font-bold text-foreground">{site.name}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Instant construction estimate for your plot, then a free site visit &amp; exact fixed
              quote.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1 text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div>
            <p className={labelClass}>Category</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(["residential", "commercial"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={optionBtnClass(category === cat)}
                >
                  {cat === "residential" ? "Residential" : "Commercial"}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className={labelClass}>Plot size</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {category === "residential"
                ? RESIDENTIAL_PRESETS.map((preset, idx) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setResIdx(idx);
                        setCustomResArea(null);
                      }}
                      className={optionBtnClass(idx === resIdx)}
                    >
                      {preset.label}
                    </button>
                  ))
                : COMMERCIAL_PRESETS.map((preset, idx) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setComIdx(idx);
                        setCustomComFloorArea(null);
                      }}
                      className={optionBtnClass(idx === comIdx)}
                    >
                      {preset.label}
                    </button>
                  ))}
            </div>
          </div>

          {category === "residential" ? (
            <div>
              <div className="flex items-center justify-between">
                <p className={labelClass}>Covered area</p>
                <span className="text-sm font-bold tabular-nums text-primary">
                  {activeResArea.toLocaleString()} Sq.ft
                </span>
              </div>
              <input
                type="number"
                min={100}
                value={activeResArea}
                onChange={(e) => setCustomResArea(Math.max(0, Number(e.target.value)))}
                className="mt-3 w-full rounded-lg border border-border bg-background/40 px-3 py-2.5 text-sm font-semibold tabular-nums text-foreground outline-none focus:border-primary"
                aria-label="Covered area in square feet"
              />
              <p className="mt-2 text-[0.7rem] leading-relaxed text-muted-foreground">
                Sheet covered area reference: {selectedRes.area.toLocaleString()} Sq.ft.
              </p>
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <p className={labelClass}>Covered area / floor</p>
                  <span className="text-sm font-bold tabular-nums text-primary">
                    {activeComFloorArea.toLocaleString()} Sq.ft
                  </span>
                </div>
                <input
                  type="number"
                  min={100}
                  value={activeComFloorArea}
                  onChange={(e) => setCustomComFloorArea(Math.max(0, Number(e.target.value)))}
                  className="mt-3 w-full rounded-lg border border-border bg-background/40 px-3 py-2.5 text-sm font-semibold tabular-nums text-foreground outline-none focus:border-primary"
                  aria-label="Single floor covered area in square feet"
                />
                <p className="mt-2 text-[0.7rem] leading-relaxed text-muted-foreground">
                  Ground-floor reference range: {selectedCom.groundFloorAreaMin.toLocaleString()}–
                  {selectedCom.groundFloorAreaMax.toLocaleString()} Sq.ft. Total area is based on
                  the number of floors selected.
                </p>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <p className={labelClass}>Number of floors *</p>
                  <span className="text-sm font-bold tabular-nums text-primary">{floors}</span>
                </div>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={floors}
                  onChange={(e) =>
                    setFloors(Math.min(20, Math.max(1, Number(e.target.value) || 1)))
                  }
                  className="mt-3 w-full rounded-lg border border-border bg-background/40 px-3 py-2.5 text-sm font-semibold tabular-nums text-foreground outline-none focus:border-primary"
                  aria-label="Number of floors"
                />
              </div>
            </>
          )}

          <div>
            <p className={labelClass}>Scope of work</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {category === "residential"
                ? RESIDENTIAL_SCOPES.map((scope) => (
                    <button
                      key={scope.id}
                      type="button"
                      onClick={() => setResScopes([scope.id])}
                      className={optionBtnClass(resScopes.includes(scope.id))}
                    >
                      {scope.label}
                    </button>
                  ))
                : COMMERCIAL_SCOPES.map((scope) => (
                    <button
                      key={scope.id}
                      type="button"
                      onClick={() => setComScopes((prev) => toggleCommercialScope(prev, scope.id))}
                      className={optionBtnClass(comScopes.includes(scope.id))}
                    >
                      {scope.label}
                    </button>
                  ))}
            </div>
            {(category === "residential"
              ? resScopes.includes("finishing")
              : comScopes.includes("finishing")) && (
              <p className="mt-2 text-[0.7rem] leading-relaxed text-muted-foreground">
                Finishing package includes grey structure &amp; complete finish (PKR{" "}
                {FINISHING_RATE_RANGE.min.toLocaleString()} –{" "}
                {FINISHING_RATE_RANGE.max.toLocaleString()}/Sq.ft).
              </p>
            )}
            {(category === "residential"
              ? resScopes.includes("grey")
              : comScopes.includes("grey")) && (
              <p className="mt-2 text-[0.7rem] leading-relaxed text-muted-foreground">
                Grey structure rate range: PKR {GREY_RATE_RANGE.min.toLocaleString()} –{" "}
                {GREY_RATE_RANGE.max.toLocaleString()}/Sq.ft.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-primary/40 bg-primary/10 p-5">
            <p className="text-center text-[0.65rem] font-bold uppercase tracking-[0.18em] text-primary">
              {plotLabel} · {category === "residential" ? "Residential" : "Commercial"}
            </p>
            <p className="mt-1 text-center text-[0.7rem] tabular-nums text-muted-foreground">
              Total covered area {totalArea.toLocaleString()} Sq.ft
              {category === "commercial"
                ? ` (${activeComFloorArea.toLocaleString()} × ${floors} floors)`
                : ""}
            </p>

            <div className="mt-4 space-y-2">
              {lines.length === 0 ? (
                <p className="text-center text-xs text-muted-foreground">
                  Select at least one scope of work.
                </p>
              ) : (
                lines.map((line) => (
                  <div
                    key={line.label}
                    className="flex items-baseline justify-between gap-3 text-xs"
                  >
                    <span className="text-muted-foreground">
                      {line.label}
                      <span className="ml-1 tabular-nums opacity-70">
                        @ {line.rate.toLocaleString()}/Sq.ft
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums text-foreground">
                      {formatPKR(line.amount)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4 border-t border-primary/30 pt-3 text-center">
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-primary">
                Grand total
              </p>
              <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-foreground">
                {formatPKR(total)}
              </p>
              {lines.length > 1 && totalArea > 0 && (
                <p className="mt-1 text-xs font-semibold tabular-nums text-primary">
                  @ {Math.round(total / totalArea).toLocaleString()}/Sq.ft combined
                </p>
              )}
              {maxTotal > minTotal && totalArea > 0 && (
                <p className="mt-1.5 text-[0.7rem] font-medium tabular-nums text-muted-foreground">
                  Range: {formatPKR(minTotal)} – {formatPKR(maxTotal)}
                </p>
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                Exact quote after free site visit.
              </p>
            </div>
          </div>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-primary bg-primary px-6 py-3.5 text-xs font-bold uppercase tracking-[0.15em] text-primary-foreground transition-colors hover:bg-transparent hover:text-primary"
          >
            <MessageCircle className="h-4 w-4" />
            Get exact quote on WhatsApp
          </a>

          <p className="text-center text-[0.7rem] leading-relaxed text-muted-foreground">
            {site.address} · Replies within minutes
          </p>
        </div>
      </div>
    </div>
  );
}

export function useCostCalculatorModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_CALCULATOR_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CALCULATOR_EVENT, onOpen);
  }, []);

  return { open, setOpen };
}
