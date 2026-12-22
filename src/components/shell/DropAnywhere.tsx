"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud, AlertCircle, X } from "lucide-react";
import { detectToolForFile } from "@/lib/fileDetector";
import { setPendingFiles } from "@/lib/pendingInputStore";

async function extractFilesFromDrop(dataTransfer: DataTransfer): Promise<File[]> {
  const items = dataTransfer.items;
  if (items && items.length > 0 && typeof items[0].webkitGetAsEntry === "function") {
    const collected: File[] = [];

    const readEntry = async (entry: FileSystemEntry): Promise<void> => {
      if (entry.isFile) {
        const file = await new Promise<File>((resolve, reject) => {
          (entry as FileSystemFileEntry).file(resolve, reject);
        });
        collected.push(file);
      } else if (entry.isDirectory) {
        const reader = (entry as FileSystemDirectoryEntry).createReader();
        const entries = await new Promise<FileSystemEntry[]>((resolve, reject) => {
          reader.readEntries(resolve, reject);
        });
        for (const child of entries) {
          await readEntry(child);
        }
      }
    };

    for (let i = 0; i < items.length; i++) {
      const entry = items[i].webkitGetAsEntry();
      if (entry) {
        await readEntry(entry);
      }
    }
    if (collected.length > 0) return collected;
  }

  return Array.from(dataTransfer.files);
}

function isInsideImageDropzone(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    Boolean(target.closest("[data-image-dropzone], [data-file-dropzone]"))
  );
}

export function DropAnywhere() {
  const router = useRouter();
  const [isDragging, setIsDragging] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const dragDepth = useRef(0);

  useEffect(() => {
    const handleDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      if (isInsideImageDropzone(e.target)) return;
      e.preventDefault();
      dragDepth.current += 1;
      setIsDragging(true);
    };

    const handleDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      if (isInsideImageDropzone(e.target)) return;
      e.preventDefault();
    };

    const handleDragLeave = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      if (isInsideImageDropzone(e.target)) return;
      e.preventDefault();
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (dragDepth.current === 0) {
        setIsDragging(false);
      }
    };

    const handleDrop = async (e: DragEvent) => {
      if (!e.dataTransfer) return;
      e.preventDefault();
      dragDepth.current = 0;
      setIsDragging(false);

      if (isInsideImageDropzone(e.target)) return;

      const droppedFiles = await extractFilesFromDrop(e.dataTransfer);
      if (!droppedFiles.length) return;

      const firstMatch = droppedFiles
        .map((file) => ({ file, tool: detectToolForFile(file) }))
        .find((item) => item.tool !== null);

      if (!firstMatch || !firstMatch.tool) {
        setNotice(
          `Unsupported file "${droppedFiles[0].name}". Supported: .pdf, .png, .jpg, .jpeg, .webp, .json.`
        );
        return;
      }

      const targetTool = firstMatch.tool;
      const matchingFiles = droppedFiles.filter(
        (file) => detectToolForFile(file)?.slug === targetTool.slug
      );

      setNotice(null);
      setPendingFiles(targetTool.slug, matchingFiles);
      window.dispatchEvent(new CustomEvent("onedrop:pending-input"));
      router.push(`/${targetTool.slug}`);
    };

    window.addEventListener("dragenter", handleDragEnter);
    window.addEventListener("dragover", handleDragOver);
    window.addEventListener("dragleave", handleDragLeave);
    window.addEventListener("drop", handleDrop);

    return () => {
      window.removeEventListener("dragenter", handleDragEnter);
      window.removeEventListener("dragover", handleDragOver);
      window.removeEventListener("dragleave", handleDragLeave);
      window.removeEventListener("drop", handleDrop);
    };
  }, [router]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <>
      {isDragging && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-overlay)] backdrop-blur-xs"
        >
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[var(--accent-primary)] bg-[var(--bg-card)] px-8 py-7 text-center shadow-2xl">
            <UploadCloud
              className="h-10 w-10 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <p className="text-base font-semibold text-[var(--text-primary)]">
              Drop file(s) or folder to open &amp; queue
            </p>
            <p className="font-mono text-xs text-[var(--text-secondary)]">
              .pdf · .png · .jpg · .webp · .json
            </p>
          </div>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="fixed left-1/2 top-3 z-50 flex max-w-md -translate-x-1/2 items-start gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-3 text-xs text-[var(--text-primary)] shadow-lg"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]"
            aria-hidden="true"
          />
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="ml-1 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
