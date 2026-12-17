// The filter bar used by both the Board and the List.
// Filters are kept in the URL (?q=login&priority=high&assignee=me),
// so the browser's Back button and a copied link keep them.
import { useEffect, useState } from 'react';
import { PRIORITIES } from '../constants.js';
import { PRIORITY_TEXT } from './PriorityMeter.jsx';

export function readFilters(params) {
  return {
    q: params.get('q') || '',
    priority: params.get('priority') || '',
    assignee: params.get('assignee') || '',
  };
}

export default function IssueFilters({ params, setParams, extra }) {
  const filters = readFilters(params);
  const [text, setText] = useState(filters.q);

  function setFilter(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value); else next.delete(name);
    next.delete('page'); // any filter change goes back to page 1
    setParams(next, { replace: true });
  }

  // Wait until you stop typing for 300 ms, so we don't send one request per key press.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (text.trim() !== filters.q) setFilter('q', text.trim());
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const active = filters.q || filters.priority || filters.assignee;

  return (
    <div className="filter-bar" role="search">
      <input
        type="search"
        className="filter-search"
        placeholder="Search issues"
        aria-label="Search titles and descriptions"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <select aria-label="Priority" value={filters.priority} onChange={(e) => setFilter('priority', e.target.value)}>
        <option value="">All priorities</option>
        {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_TEXT[p]}</option>)}
      </select>
      <div className="chip-toggle" role="group" aria-label="Assignee">
        <button type="button" aria-pressed={filters.assignee === 'me'} onClick={() => setFilter('assignee', filters.assignee === 'me' ? '' : 'me')}>
          Assigned to me
        </button>
        <button type="button" aria-pressed={filters.assignee === 'unassigned'} onClick={() => setFilter('assignee', filters.assignee === 'unassigned' ? '' : 'unassigned')}>
          Unassigned
        </button>
      </div>
      {extra}
      {active && (
        <button type="button" className="link-button clear" onClick={() => { setText(''); setParams({}, { replace: true }); }}>
          Clear filters
        </button>
      )}
    </div>
  );
}
