import {
  Braces,
  QrCode,
  Image as ImageIcon,
  FileArchive,
  Palette,
  AlignLeft,
  Receipt,
  Calculator,
  ArrowLeftRight,
  Languages,
  FileSpreadsheet,
  Truck,
  FileMinus2,
  SearchCode,
  ShieldCheck,
  Barcode,
} from "lucide-react";
import type { ToolDefinition } from "@/config/tools";

interface ToolIconProps {
  name: ToolDefinition["iconName"];
  className?: string;
}

const ICON_MAP = {
  Braces,
  QrCode,
  Image: ImageIcon,
  FileArchive,
  Palette,
  AlignLeft,
  Receipt,
  Calculator,
  ArrowLeftRight,
  Languages,
  FileSpreadsheet,
  Truck,
  FileMinus2,
  SearchCode,
  ShieldCheck,
  Barcode,
} as const;

export function ToolIcon({ name, className = "h-4 w-4" }: ToolIconProps) {
  const Icon = ICON_MAP[name];
  return <Icon className={className} aria-hidden="true" />;
}
