// A label like "bug" with the label's own color as a small dot.
export default function LabelChip({ label }) {
  return (
    <span className="label-chip">
      <span className="label-dot" style={{ background: label.color }} aria-hidden="true" />
      {label.name}
    </span>
  );
}
