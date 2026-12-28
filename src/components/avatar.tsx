const COLORS = ["#1d5bd6", "#0f6b78", "#16733e", "#7d4b00", "#5b3fb0", "#48566e", "#9b2c6b"];

export function Avatar({ name, className = "size-10 text-sm" }: { name: string; className?: string }) {
  const words = name.trim().split(/\s+/);
  const initials = ((words[0]?.[0] ?? "") + (words.length > 1 ? words.at(-1)![0] : "")).toUpperCase();
  const hash = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return <span aria-hidden className={`inline-grid shrink-0 place-items-center rounded-full font-bold text-white ${className}`} style={{ background: COLORS[hash % COLORS.length] }}>{initials}</span>;
}
