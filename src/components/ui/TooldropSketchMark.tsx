interface TooldropSketchMarkProps {
  className?: string;
}

export function TooldropSketchMark({
  className = "h-6 w-6",
}: TooldropSketchMarkProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="7 7 34 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        x="10"
        y="10"
        width="28"
        height="28"
        rx="7"
        transform="rotate(-7 24 24)"
        fill="var(--brand-fill)"
        stroke="var(--brand-ink)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16.5 10.8c-2.8.2-4.5 1.8-4.4 4.6l1.5 17.7c.2 2.7 1.8 4.1 4.5 3.9"
        transform="rotate(-7 24 24)"
        stroke="var(--brand-ink)"
        strokeWidth="1"
        strokeLinecap="round"
        opacity=".55"
      />
      <path d="m23.2 15.8 1.5 14.1m-5.1-4.1 5.3 4.6 4.2-5.5" stroke="var(--brand-ink)" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m24.8 16.4 1.3 12.9m-5.8-2.8 4.8 4.1" stroke="var(--brand-ink)" strokeWidth=".8" strokeLinecap="round" opacity=".55" />
    </svg>
  );
}
