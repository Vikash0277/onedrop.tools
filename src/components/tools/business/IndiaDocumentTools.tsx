"use client";

import { useMemo, useState } from "react";
import { ResultActions } from "@/components/tools/developer/ResultActions";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";

export function IndiaDocumentTemplate({ slug }: { slug: string }) {
  const [name, setName] = useState("");
  const [organization, setOrganization] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  const documentText = useMemo(() => {
    if (!name.trim() && !organization.trim() && !subject.trim() && !body.trim()) return "";
    const heading =
      slug === "leave-application-generator" ? "Leave Application" :
      slug === "school-leave-letter-generator" ? "School Leave Letter" :
      slug === "noc-letter-generator" ? "No Objection Certificate Template" :
      slug === "bonafide-certificate-generator" ? "Bonafide Certificate Template" :
      "Application Letter";
    return `${heading}\n\nTo,\n${organization.trim() || "The Concerned Authority"}\n\nSubject: ${subject.trim() || heading}\n\nRespected Sir/Madam,\n\n${body.trim() || `I request you to consider this ${heading.toLowerCase()} and provide the necessary response.`}\n\nThank you.\n\nSincerely,\n${name.trim() || "Your Name"}`;
  }, [body, name, organization, slug, subject]);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="india-doc-name" className={labelClass}>Name</label>
          <input id="india-doc-name" value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="india-doc-org" className={labelClass}>Organization or authority</label>
          <input id="india-doc-org" value={organization} onChange={(event) => setOrganization(event.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="india-doc-subject" className={labelClass}>Subject</label>
          <input id="india-doc-subject" value={subject} onChange={(event) => setSubject(event.target.value)} className={inputClass} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="india-doc-body" className={labelClass}>Details</label>
          <textarea id="india-doc-body" value={body} onChange={(event) => setBody(event.target.value)} rows={7} className={inputClass} />
        </div>
      </div>
      {documentText ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="flex items-start justify-between gap-3">
            <pre className="whitespace-pre-wrap text-base leading-relaxed text-[var(--text-primary)]">{documentText}</pre>
            <ResultActions value={documentText} fileName="india-letter-template.txt" />
          </div>
          <p className="mt-3 text-sm text-[var(--text-secondary)]">Template only. For general use, not legal advice or an official document.</p>
        </div>
      ) : (
        <p className="text-sm text-[var(--text-muted)]">Enter the template details to create the letter or application.</p>
      )}
    </div>
  );
}

export function IndiaDocumentScanner({ slug }: { slug: string }) {
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState("");

  function acceptFile(file?: File) {
    if (!file) return;
    setFileName(file.name);
    if (file.type.startsWith("image/")) {
      setPreview((current) => {
        if (current) URL.revokeObjectURL(current);
        return URL.createObjectURL(file);
      });
    } else {
      setPreview("");
    }
  }

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="india-document-file" className={labelClass}>Document or image</label>
        <input
          id="india-document-file"
          type="file"
          accept="image/*,application/pdf"
          onChange={(event) => acceptFile(event.target.files?.[0])}
          className={inputClass}
        />
      </div>
      {fileName && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <p className="font-mono text-sm text-[var(--text-primary)]">{fileName}</p>
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Document preview" className="mt-3 max-h-96 max-w-full rounded-xl border border-[var(--border-subtle)]" />
          )}
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            {slug === "scan-document-to-pdf"
              ? "PDF assembly will use the browser canvas workflow. Image preview remains local."
              : "The document preview is local and not uploaded."}
          </p>
        </div>
      )}
    </div>
  );
}
