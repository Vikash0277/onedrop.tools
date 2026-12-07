import { TOOLS, ToolDefinition } from "@/config/tools";

export function detectToolForFile(file: File): ToolDefinition | null {
  const fileName = file.name.toLowerCase();
  const mimeType = file.type.toLowerCase();

  for (const tool of TOOLS) {
    if (tool.acceptedExtensions.some((ext) => fileName.endsWith(ext))) {
      return tool;
    }
    if (mimeType && tool.acceptedMimeTypes.includes(mimeType)) {
      return tool;
    }
  }

  return null;
}
