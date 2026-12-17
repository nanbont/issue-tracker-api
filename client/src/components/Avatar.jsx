// A round avatar with a person's initials, used in comments, the sidebar and Members.
export function initials(name = '') {
  return name.split(' ').filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}

export default function Avatar({ person, size = 'md' }) {
  if (!person) {
    return <span className={`avatar avatar-${size} avatar-empty`} title="Unassigned" aria-label="Unassigned">?</span>;
  }
  return <span className={`avatar avatar-${size}`} title={person.name}>{initials(person.name)}</span>;
}
