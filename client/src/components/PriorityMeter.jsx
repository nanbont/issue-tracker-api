// Shows priority as 1 to 4 filled bars (like phone signal bars),
// with the word next to it so it does not rely on color alone.
const LEVEL = { low: 1, medium: 2, high: 3, critical: 4 };
export const PRIORITY_TEXT = { low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical' };

export default function PriorityMeter({ priority }) {
  const level = LEVEL[priority];
  return (
    <span className={`priority priority-${priority}`}>
      <span className="priority-bars" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={n <= level ? 'bar on' : 'bar'} />
        ))}
      </span>
      {PRIORITY_TEXT[priority]}
    </span>
  );
}
