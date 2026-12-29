"use client";

import { ConfigFormTool, type FormToolConfig } from "@/components/tools/phaseTools/ConfigFormTool";
import {
  bighaToSqFt,
  calculateBricks,
  calculateCarpetArea,
  calculateCement,
  calculateConcrete,
  calculateFlooring,
  calculatePaint,
  calculateRebar,
  calculateRoofing,
  calculateStaircase,
  calculateTile,
  calculateWallpaper,
} from "@/lib/engines/phase33";
import { BIGHA_BY_STATE, convertLandArea, getAllLandUnits } from "@/lib/engines/indiaLand";

const num = (value: string, label: string): number => {
  if (value.trim() === "") throw new Error(`${label} is required.`);
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`${label} must be a number.`);
  return parsed;
};
const fmt = (value: number, digits = 2) => value.toLocaleString("en-IN", { maximumFractionDigits: digits, minimumFractionDigits: 0 });
const money = (value: number) => `₹${fmt(value, 2)}`;
const landOptions = () => getAllLandUnits().map((unit) => ({ value: unit.id, label: unit.name }));

const CONFIGS: Record<string, FormToolConfig> = {
  "bigha-to-sq-ft-calculator": {
    live: true,
    fields: [
      { id: "value", label: "Bigha value", type: "number", defaultValue: "1", min: 0, step: "any" },
      { id: "state", label: "State (bigha size varies)", type: "select", defaultValue: "uttar-pradesh", options: Object.entries(BIGHA_BY_STATE).map(([key, item]) => ({ value: key, label: `${key.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} — ${fmt(item.sqFt)} sq ft` })) },
    ],
    run: (values) => {
      const result = bighaToSqFt(num(values.value, "Bigha value"), values.state);
      return [`Result: ${fmt(result.sqFt)} sq ft`, `Square metres: ${fmt(result.sqM, 3)} sq m`, `Acres: ${fmt(result.acres, 4)} acres`, `Factor used: 1 bigha = ${fmt(result.factor)} sq ft`, `Note: ${result.note}`].join("\n");
    },
    outputLabel: "Bigha conversion",
    fileName: "bigha-to-sq-ft.txt",
  },
  "brick-calculator": {
    live: true,
    fields: [
      { id: "length", label: "Wall length (ft)", type: "number", defaultValue: "20", min: 0, step: "any" },
      { id: "height", label: "Wall height (ft)", type: "number", defaultValue: "10", min: 0, step: "any" },
      { id: "thickness", label: "Wall thickness (inches)", type: "number", defaultValue: "9", min: 0, step: "any" },
      { id: "openings", label: "Openings area (sq ft)", type: "number", defaultValue: "20", min: 0, step: "any" },
      { id: "waste", label: "Waste allowance (%)", type: "number", defaultValue: "5", min: 0, step: "any" },
    ],
    run: (v) => {
      const r = calculateBricks({ wallLengthFt: num(v.length, "Wall length"), wallHeightFt: num(v.height, "Wall height"), thicknessIn: num(v.thickness, "Wall thickness"), openingsSqFt: num(v.openings, "Openings area"), wastePercent: num(v.waste, "Waste") });
      return `Net wall area: ${fmt(r.netAreaSqFt)} sq ft\nWall volume: ${fmt(r.volumeM3, 3)} m³\nBricks (nominal 200×100×100 mm): ${r.baseBricks}\nBricks with ${fmt(r.wastePercent)}% waste: ${r.totalBricks}\nApproximate mortar: ${fmt(r.mortarM3, 3)} m³\nAssumption: nominal brick with mortar joints; confirm with your mason.`;
    },
    outputLabel: "Brick estimate",
    fileName: "brick-calculator.txt",
  },
  "cement-calculator": {
    live: true,
    fields: [
      { id: "volume", label: "Wet concrete volume (m³)", type: "number", defaultValue: "1", min: 0, step: "any" },
      { id: "grade", label: "Concrete grade", type: "select", defaultValue: "M20", options: ["M25", "M20", "M15", "M10", "M75"].map((g) => ({ value: g, label: g === "M75" ? "M7.5 (1 : 4 : 8)" : `${g} (1 : 1.5 : 3 style nominal mix)` })) },
    ],
    run: (v) => {
      const r = calculateCement({ wetVolumeM3: num(v.volume, "Wet volume"), grade: v.grade });
      return `Grade/mix: ${r.mixLabel}\nDry volume (×1.54): ${fmt(r.dryVolumeM3, 3)} m³\nCement: ${fmt(r.cementKg)} kg ≈ ${r.bags} bags of 50 kg\nSand: ${fmt(r.sandCft, 2)} cubic feet\nAggregate: ${fmt(r.aggregateCft, 2)} cubic feet\nWater (approx. w/c 0.5): ${fmt(r.waterLitres)} litres\nNominal mix estimate only; use design mix for structural work.`;
    },
    outputLabel: "Cement, sand and aggregate",
    fileName: "cement-estimate.txt",
  },
  "concrete-calculator": {
    live: true,
    fields: [
      { id: "length", label: "Length (ft)", type: "number", defaultValue: "10", min: 0, step: "any" },
      { id: "width", label: "Width (ft)", type: "number", defaultValue: "10", min: 0, step: "any" },
      { id: "thickness", label: "Thickness (inches)", type: "number", defaultValue: "4", min: 0, step: "any" },
      { id: "grade", label: "Concrete grade", type: "select", defaultValue: "M20", options: ["M25", "M20", "M15", "M10", "M75"].map((g) => ({ value: g, label: g })) },
      { id: "price", label: "Cement price per 50 kg bag (₹)", type: "number", defaultValue: "420", min: 0, step: "any" },
    ],
    run: (v) => {
      const r = calculateConcrete({ lengthFt: num(v.length, "Length"), widthFt: num(v.width, "Width"), thicknessIn: num(v.thickness, "Thickness"), grade: v.grade, pricePerBag: num(v.price, "Cement price") });
      return `Slab area: ${fmt(r.areaSqFt)} sq ft\nWet volume: ${fmt(r.volumeM3, 3)} m³\nCement: ${fmt(r.cementKg)} kg ≈ ${r.bags} bags\nSand: ${fmt(r.sandCft, 2)} cu ft\nAggregate: ${fmt(r.aggregateCft, 2)} cu ft\nWater: ${fmt(r.waterLitres)} L\nEstimated cement cost: ${money(r.bagsCost)}\nNominal mix estimate; verify with a structural engineer for load-bearing slabs.`;
    },
    outputLabel: "Concrete estimate",
    fileName: "concrete-estimate.txt",
  },
  "flooring-calculator": {
    live: true,
    fields: [
      { id: "length", label: "Room length (ft)", type: "number", defaultValue: "12", min: 0, step: "any" },
      { id: "width", label: "Room width (ft)", type: "number", defaultValue: "10", min: 0, step: "any" },
      { id: "tileLength", label: "Tile length (cm)", type: "number", defaultValue: "60", min: 0, step: "any" },
      { id: "tileWidth", label: "Tile width (cm)", type: "number", defaultValue: "60", min: 0, step: "any" },
      { id: "waste", label: "Waste allowance (%)", type: "number", defaultValue: "10", min: 0, step: "any" },
      { id: "price", label: "Price per tile (₹)", type: "number", defaultValue: "150", min: 0, step: "any" },
    ],
    run: (v) => {
      const r = calculateFlooring({ lengthFt: num(v.length, "Room length"), widthFt: num(v.width, "Room width"), tileLengthCm: num(v.tileLength, "Tile length"), tileWidthCm: num(v.tileWidth, "Tile width"), wastePercent: num(v.waste, "Waste"), pricePerTile: num(v.price, "Tile price") });
      return `Room area: ${fmt(r.areaSqFt)} sq ft (${fmt(r.areaSqM, 2)} m²)\nTile size: ${fmt(r.tileSqFt, 3)} sq ft per tile\nTiles needed (incl. ${fmt(r.wastePercent)}% waste): ${r.tiles}\nEstimated tile cost: ${money(r.cost)}\nBuy an extra box if cutting around doorways or diagonals.`;
    },
    outputLabel: "Flooring estimate",
    fileName: "flooring-estimate.txt",
  },
  "paint-calculator": {
    live: true,
    fields: [
      { id: "area", label: "Total wall area (sq ft)", type: "number", defaultValue: "500", min: 0, step: "any" },
      { id: "coats", label: "Number of coats", type: "number", defaultValue: "2", min: 1, step: 1 },
      { id: "coverage", label: "Coverage per litre (sq ft)", type: "number", defaultValue: "120", min: 1, step: "any" },
      { id: "price", label: "Price per litre (₹)", type: "number", defaultValue: "350", min: 0, step: "any" },
    ],
    run: (v) => {
      const r = calculatePaint({ wallAreaSqFt: num(v.area, "Wall area"), coats: num(v.coats, "Coats"), coverageSqFtPerLitre: num(v.coverage, "Coverage"), pricePerLitre: num(v.price, "Paint price") });
      return `Paint needed: ${fmt(r.litres, 2)} litres for ${fmt(r.coats)} coat(s)\n1 L packs: ${r.buckets1L}\n4 L packs: ${r.buckets4L}\nEstimated paint cost: ${money(r.cost)}\nActual coverage depends on surface texture, primer and paint brand.`;
    },
    outputLabel: "Paint estimate",
    fileName: "paint-estimate.txt",
  },
  "rebar-weight-calculator": {
    live: true,
    fields: [
      { id: "diameter", label: "Bar diameter (mm)", type: "number", defaultValue: "12", min: 0, step: "any" },
      { id: "length", label: "Length per bar (m)", type: "number", defaultValue: "12", min: 0, step: "any" },
      { id: "bars", label: "Number of bars", type: "number", defaultValue: "10", min: 0, step: "any" },
      { id: "price", label: "Steel price per kg (₹)", type: "number", defaultValue: "65", min: 0, step: "any" },
    ],
    run: (v) => {
      const r = calculateRebar({ diameterMm: num(v.diameter, "Diameter"), lengthM: num(v.length, "Length"), bars: num(v.bars, "Bars"), pricePerKg: num(v.price, "Price") });
      return `Unit weight: ${fmt(r.kgPerM, 3)} kg/m (d²/162)\nWeight per bar: ${fmt(r.perBarKg, 3)} kg\nTotal weight (${fmt(num(v.bars, "Bars"), 0)} bars): ${fmt(r.totalKg)} kg = ${fmt(r.totalTonnes, 4)} tonnes\nEstimated cost: ${money(r.cost)}`;
    },
    outputLabel: "Rebar weight",
    fileName: "rebar-weight.txt",
  },
  "roofing-calculator": {
    live: true,
    fields: [
      { id: "length", label: "Building length (ft)", type: "number", defaultValue: "30", min: 0, step: "any" },
      { id: "width", label: "Building width (ft)", type: "number", defaultValue: "20", min: 0, step: "any" },
      { id: "pitch", label: "Roof pitch (degrees)", type: "number", defaultValue: "25", min: 0, max: 75, step: "any" },
      { id: "overhang", label: "Overhang per side (ft)", type: "number", defaultValue: "1", min: 0, step: "any" },
      { id: "waste", label: "Waste allowance (%)", type: "number", defaultValue: "10", min: 0, step: "any" },
      { id: "sheet", label: "Coverage per sheet (sq ft)", type: "number", defaultValue: "30", min: 1, step: "any" },
    ],
    run: (v) => {
      const r = calculateRoofing({ lengthFt: num(v.length, "Building length"), widthFt: num(v.width, "Building width"), pitchDegrees: num(v.pitch, "Pitch"), overhangFt: num(v.overhang, "Overhang"), wastePercent: num(v.waste, "Waste"), sheetCoverageSqFt: num(v.sheet, "Sheet coverage") });
      return `Plan area incl. overhangs: ${fmt(r.planAreaSqFt)} sq ft\nSlope factor: ${fmt(r.slopeFactor, 4)}\nSloped roof area: ${fmt(r.roofAreaSqFt)} sq ft\nSheets needed (incl. ${fmt(r.wastePercent)}% waste): ${r.sheets}\nSheet coverage is a simple area estimate; check laps and ridges with your supplier.`;
    },
    outputLabel: "Roofing estimate",
    fileName: "roofing-estimate.txt",
  },
  "staircase-calculator": {
    live: true,
    fields: [
      { id: "rise", label: "Total floor-to-floor rise (ft)", type: "number", defaultValue: "10", min: 0, step: "any" },
      { id: "preferred", label: "Preferred riser height (inches)", type: "number", defaultValue: "7", min: 1, step: "any" },
      { id: "tread", label: "Tread depth (inches)", type: "number", defaultValue: "10", min: 1, step: "any" },
      { id: "width", label: "Stair width (ft)", type: "number", defaultValue: "3.5", min: 1, step: "any" },
    ],
    run: (v) => {
      const r = calculateStaircase({ totalRiseFt: num(v.rise, "Total rise"), preferredRiserIn: num(v.preferred, "Preferred riser"), treadIn: num(v.tread, "Tread"), widthFt: num(v.width, "Width") });
      return `Risers: ${r.risers}\nActual riser height: ${fmt(r.actualRiserIn)} in\nTreads: ${r.treads}\nTotal run: ${fmt(r.totalRunFt)} ft\nStringer length: ${fmt(r.stringerFt)} ft\nSuggested 2×12 stringers: ${r.stringerCount}\nCheck local building code for maximum riser and minimum tread before building.`;
    },
    outputLabel: "Staircase dimensions",
    fileName: "staircase.txt",
  },
  "tile-calculator": {
    live: true,
    fields: [
      { id: "area", label: "Area to tile (sq ft)", type: "number", defaultValue: "120", min: 0, step: "any" },
      { id: "length", label: "Tile length (inches)", type: "number", defaultValue: "24", min: 0, step: "any" },
      { id: "width", label: "Tile width (inches)", type: "number", defaultValue: "24", min: 0, step: "any" },
      { id: "waste", label: "Waste allowance (%)", type: "number", defaultValue: "10", min: 0, step: "any" },
      { id: "perBox", label: "Tiles per box", type: "number", defaultValue: "2", min: 1, step: 1 },
      { id: "price", label: "Price per box (₹)", type: "number", defaultValue: "1200", min: 0, step: "any" },
    ],
    run: (v) => {
      const r = calculateTile({ areaSqFt: num(v.area, "Area"), tileLengthIn: num(v.length, "Tile length"), tileWidthIn: num(v.width, "Tile width"), wastePercent: num(v.waste, "Waste"), piecesPerBox: num(v.perBox, "Tiles per box"), pricePerBox: num(v.price, "Box price") });
      return `Area: ${fmt(r.areaSqFt)} sq ft\nTile coverage: ${fmt(r.tileSqFt, 3)} sq ft each\nTiles needed (incl. waste): ${r.tiles}\nBoxes needed: ${r.boxes}\nEstimated cost: ${money(r.cost)}`;
    },
    outputLabel: "Tile estimate",
    fileName: "tile-estimate.txt",
  },
  "unit-converter-for-land-india": {
    live: true,
    fields: [
      { id: "value", label: "Area value", type: "number", defaultValue: "1", min: 0, step: "any" },
      { id: "from", label: "From unit", type: "select", defaultValue: "bigha", options: landOptions() },
      { id: "to", label: "To unit", type: "select", defaultValue: "sq-ft", options: landOptions() },
    ],
    run: (v) => {
      const result = convertLandArea(num(v.value, "Value"), v.from, v.to);
      return `${fmt(num(v.value, "Value"), 6)} ${result.fromUnit} = ${fmt(result.value, 6)} ${result.toUnit}\nFactor used: ${fmt(result.factorUsed, 4)} sq ft per ${result.fromUnit}\n${result.note}`;
    },
    outputLabel: "Land area conversion",
    fileName: "land-area-conversion.txt",
  },
  "wallpaper-calculator": {
    live: true,
    fields: [
      { id: "area", label: "Wall area (sq ft)", type: "number", defaultValue: "400", min: 0, step: "any" },
      { id: "coverage", label: "Coverage per roll (sq ft)", type: "number", defaultValue: "56", min: 1, step: "any" },
      { id: "waste", label: "Pattern repeat / waste (%)", type: "number", defaultValue: "10", min: 0, step: "any" },
      { id: "price", label: "Price per roll (₹)", type: "number", defaultValue: "800", min: 0, step: "any" },
    ],
    run: (v) => {
      const r = calculateWallpaper({ wallAreaSqFt: num(v.area, "Wall area"), rollCoverageSqFt: num(v.coverage, "Coverage"), wastePercent: num(v.waste, "Waste"), pricePerRoll: num(v.price, "Roll price") });
      return `Wall area: ${fmt(r.wallAreaSqFt)} sq ft\nRolls needed (incl. ${fmt(r.wastePercent)}% waste): ${r.rolls}\nEstimated wallpaper cost: ${money(r.cost)}\nRoll coverage varies by width and pattern repeat; confirm on the roll label.`;
    },
    outputLabel: "Wallpaper estimate",
    fileName: "wallpaper-estimate.txt",
  },
  "carpet-area-calculator": {
    live: true,
    fields: [
      { id: "builtUp", label: "Built-up area (sq ft)", type: "number", defaultValue: "1000", min: 0, step: "any" },
      { id: "percent", label: "Carpet area as % of built-up", type: "number", defaultValue: "70", min: 1, max: 100, step: "any" },
    ],
    run: (v) => {
      const pct = num(v.percent, "Percentage");
      if (pct > 100 || pct < 1) throw new Error("Carpet percentage must be between 1 and 100.");
      const r = calculateCarpetArea({ builtUpAreaSqFt: num(v.builtUp, "Built-up area"), carpetPercent: pct });
      return `Built-up area: ${fmt(r.builtUpAreaSqFt)} sq ft\nCarpet area (${fmt(r.efficiencyPercent)}%): ${fmt(r.carpetAreaSqFt)} sq ft (${fmt(r.carpetAreaSqM, 2)} m²)\nRERA carpet area excludes external walls and common areas; use the sale agreement figure where available.`;
    },
    outputLabel: "Carpet area",
    fileName: "carpet-area.txt",
  },
};

export function ConstructionPhase3Tool({ slug }: { slug: string }) {
  const config = CONFIGS[slug];
  if (!config) return null;
  return <ConfigFormTool slug={slug} config={config} />;
}
