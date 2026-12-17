// Filled status icons in the Fluent style, plus the app launcher and brand mark.
type P = { className?: string };
export const CheckmarkCircle = ({ className }: P) => <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden><path d="M10 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm3.36 5.65a.5.5 0 0 0-.64-.06l-.07.06L9 11.3 7.35 9.65l-.07-.06a.5.5 0 0 0-.7.7l.07.07 2 2 .07.06c.17.11.4.11.56 0l.07-.06 4-4 .06-.07a.5.5 0 0 0-.06-.64Z" /></svg>;
export const ErrorCircle = ({ className }: P) => <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden><path d="M10 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm0 10.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5ZM10 6a.5.5 0 0 0-.5.41v4.68a.5.5 0 0 0 1 0V6.5A.5.5 0 0 0 10 6Z" /></svg>;
export const Info = ({ className }: P) => <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden><path d="M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0ZM9.5 8.91a.5.5 0 0 1 1 0V13.6a.5.5 0 0 1-1 0V8.9Zm-.25-2.16a.75.75 0 1 1 1.5 0 .75.75 0 0 1-1.5 0Z" /></svg>;
export const Waffle = ({ className }: P) => <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden>{[3, 9, 15].flatMap(y => [3, 9, 15].map(x => <rect key={`${x}${y}`} x={x} y={y} width="2.4" height="2.4" rx=".4" />))}</svg>;
export const Logo = ({ className }: P) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden>
    <defs><linearGradient id="pc-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2B88D8" /><stop offset="1" stopColor="#0F548C" /></linearGradient><linearGradient id="pc-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#DCEBFB" /></linearGradient></defs>
    <rect x="2" y="2" width="28" height="28" rx="7" fill="url(#pc-a)" />
    <path d="M10 7.5h8.5L23 12v12.5a1 1 0 0 1-1 1H10a1 1 0 0 1-1-1v-16a1 1 0 0 1 1-1Z" fill="url(#pc-b)" />
    <path d="M18.5 7.5V11a1 1 0 0 0 1 1H23" fill="#9CC7F2" />
    <path d="M12 15.5h8M12 18.5h8M12 21.5h5" stroke="#0F6CBD" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M24.5 4.5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7Z" fill="#FFE08A" />
  </svg>);
