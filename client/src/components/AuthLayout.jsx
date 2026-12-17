// The two-part screen shared by Log in and Sign up:
// a dark panel with a small picture of the board on the left, the form on the right.
const PREVIEW = [
  { status: 'open', title: 'Contact form returns 500', who: 'MM' },
  { status: 'in_progress', title: 'New homepage hero', who: 'SM' },
  { status: 'in_progress', title: 'Add dark mode', who: 'LM' },
  { status: 'resolved', title: 'Fix footer links', who: 'AM' },
];

export default function AuthLayout({ children }) {
  return (
    <div className="auth">
      <section className="auth-intro">
        <p className="auth-brand">
          <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
          Issue Tracker
        </p>
        <h2 className="auth-tagline">Plan the work, track every bug, and see where each task stands.</h2>
        <div className="auth-preview" aria-hidden="true">
          {['open', 'in_progress', 'resolved'].map((status) => (
            <div key={status} className="preview-column">
              <span className={`preview-head edge-${status}`} />
              {PREVIEW.filter((c) => c.status === status).map((c) => (
                <div key={c.title} className={`preview-card edge-${status}`}>
                  <span>{c.title}</span>
                  <i>{c.who}</i>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>
      <section className="auth-form-side">{children}</section>
    </div>
  );
}
