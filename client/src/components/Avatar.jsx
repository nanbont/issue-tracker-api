// A round avatar with a person's initials.
// Each person always gets the same color, picked from their name,
// so you can recognise people at a glance on the board.
const COLORS = ['#2f6fde', '#c77c02', '#1e8e5a', '#8a4fd8', '#c8323c', '#0f8a9d', '#b0548c', '#5a6478'];

export function initials(name = '') {
  return name.split(' ').filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}

function colorFor(name = '') {
  let sum = 0;
  for (const char of name) sum += char.charCodeAt(0);
  return COLORS[sum % COLORS.length];
}

export default function Avatar({ person, size = 'md' }) {
  if (!person) {
    return <span className={`avatar avatar-${size} avatar-empty`} title="Unassigned" aria-label="Unassigned">?</span>;
  }
  return (
    <span className={`avatar avatar-${size}`} style={{ background: colorFor(person.name) }} title={person.name}>
      {initials(person.name)}
    </span>
  );
}
