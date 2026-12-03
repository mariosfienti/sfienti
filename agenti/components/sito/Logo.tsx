/** Marchio: un fumetto disegnato a penna con la spunta di "fatto". */
export function Mark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="none">
      <path
        d="M6.5 6.2c5.8-1.3 13.6-1.4 19.3-.2 1.5.3 2.5 1.6 2.5 3.1v10.4c0 1.6-1.1 2.9-2.7 3.1-3.4.5-7 .6-10.4.4L9 27.4l.8-4.9c-1.3-.2-2.5-.4-3.6-.7-1.4-.4-2.4-1.6-2.4-3.1V9.2c0-1.5 1.1-2.7 2.7-3z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M10.6 14.6l3.6 3.4 7.4-7.6" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Logo({ className = "text-biro" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <Mark />
      <span className="text-[1.6rem] font-bold leading-none tracking-[-0.03em]">clarillo</span>
    </span>
  );
}
