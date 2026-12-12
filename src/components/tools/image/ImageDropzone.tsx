"use client";

import { useRef, useState } from "react";
import { Image as ImageIcon, Upload } from "lucide-react";
import { ACCEPTED_IMAGE_TYPES } from "@/lib/image";

interface ImageDropzoneProps {
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  title?: string;
  hint?: string;
  compact?: boolean;
}

export function ImageDropzone({
  onFiles,
  accept = ACCEPTED_IMAGE_TYPES,
  multiple = false,
  title = "Drop an image or click to browse",
  hint = "PNG · JPG · WebP · processed locally",
  compact = false,
}: ImageDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    onFiles(multiple ? list : list.slice(0, 1));
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div
      data-image-dropzone="true"
      onDragOver={(e) => {
        if (e.dataTransfer?.types.includes("Files")) {
          e.preventDefault();
          setDragOver(true);
        }
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setDragOver(false);
      }}
      onDrop={(e) => {
        if (e.dataTransfer?.files?.length) {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }
      }}
      className={`rounded-2xl border-2 border-dashed transition-colors ${
        dragOver
          ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
          : "border-[var(--border-strong)] bg-[var(--bg-canvas)]"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
        aria-hidden="true"
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={`flex w-full flex-col items-center justify-center gap-2 rounded-2xl text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
          compact ? "px-4 py-6" : "px-4 py-10"
        }`}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
          {dragOver ? (
            <Upload className="h-5 w-5" aria-hidden="true" />
          ) : (
            <ImageIcon className="h-5 w-5" aria-hidden="true" />
          )}
        </span>
        <span className="text-sm font-semibold text-[var(--text-primary)]">
          {title}
        </span>
        <span className="font-mono text-[11px] text-[var(--text-muted)]">
          {hint}
        </span>
      </button>
    </div>
  );
}
