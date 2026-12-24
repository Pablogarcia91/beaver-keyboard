/** Two icons in one place; the outgoing one shrinks into the incoming one. */
export function IconSwap({ on, a, b }: { on: boolean; a: React.ReactNode; b: React.ReactNode }) {
  return (
    <span className="icon-swap" data-on={on || undefined}>
      <span>{a}</span>
      <span>{b}</span>
    </span>
  );
}
