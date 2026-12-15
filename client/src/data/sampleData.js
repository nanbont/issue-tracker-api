// Fake data for day 1, shaped exactly like the real API responses
// (same field names as the Mongoose models), so on day 2 we can swap
// it for real data without changing the pages much.

export const currentUser = {
  _id: 'u2',
  name: 'Adonai Manager',
  email: 'adonai@example.com',
  role: 'project_manager',
};

export const projects = [
  { _id: 'p1', name: 'Website Redesign', key: 'WEB' },
  { _id: 'p2', name: 'Mobile App', key: 'MOB' },
];

export const people = [
  { _id: 'u2', name: 'Adonai Manager', email: 'adonai@example.com' },
  { _id: 'u4', name: 'Sanjay Member', email: 'sanjay@example.com' },
  { _id: 'u5', name: 'Matteo Member', email: 'matteo@example.com' },
  { _id: 'u7', name: 'Luca Member', email: 'luca@example.com' },
];

export const labels = [
  { _id: 'l1', name: 'bug', color: '#d73a4a' },
  { _id: 'l2', name: 'feature', color: '#0e8a16' },
  { _id: 'l3', name: 'ui', color: '#1d76db' },
];

export const issues = [
  {
    _id: 'i1',
    title: 'Login button does nothing on Safari',
    description:
      'Clicking "Log in" on Safari 17 does not send the form. Chrome and Firefox work.\n\nSteps: open the login page in Safari, fill in a seeded account, press Log in.',
    status: 'open',
    priority: 'critical',
    project: projects[0],
    reporter: people[1],
    assignee: people[2],
    labels: [labels[0]],
    attachments: [],
    createdAt: '2026-12-12T09:14:00Z',
    updatedAt: '2026-12-13T16:40:00Z',
  },
  {
    _id: 'i2',
    title: 'New homepage hero section',
    description: 'Replace the old banner with the hero from the wireframe.',
    status: 'in_progress',
    priority: 'high',
    project: projects[0],
    reporter: people[0],
    assignee: people[1],
    labels: [labels[1], labels[2]],
    attachments: [
      { _id: 'a1', filename: 'wireframe.png', url: 'https://example.com/files/wireframe.png', mimeType: 'image/png', size: 48211 },
    ],
    createdAt: '2026-12-10T11:00:00Z',
    updatedAt: '2026-12-14T08:05:00Z',
  },
  {
    _id: 'i3',
    title: 'Footer links point to the old domain',
    description: '',
    status: 'resolved',
    priority: 'medium',
    project: projects[0],
    reporter: people[2],
    assignee: null,
    labels: [labels[0]],
    attachments: [],
    createdAt: '2026-12-08T15:30:00Z',
    updatedAt: '2026-12-11T10:00:00Z',
  },
  {
    _id: 'i4',
    title: 'Add dark mode setting',
    description: 'Users asked for a dark theme in the settings screen.',
    status: 'closed',
    priority: 'low',
    project: projects[0],
    reporter: people[3],
    assignee: people[3],
    labels: [labels[1]],
    attachments: [],
    createdAt: '2026-12-01T08:00:00Z',
    updatedAt: '2026-12-05T12:00:00Z',
  },
];

export const comments = [
  { _id: 'c1', issue: 'i1', author: people[2], body: 'I can reproduce it on my Mac. Looking into it today.', createdAt: '2026-12-12T10:02:00Z' },
  { _id: 'c2', issue: 'i1', author: people[0], body: 'Thanks. Please add a test once it is fixed.', createdAt: '2026-12-13T16:40:00Z' },
];

// The same lists the backend has in src/models/constants.js
export const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
export const PRIORITIES = ['low', 'medium', 'high', 'critical'];
