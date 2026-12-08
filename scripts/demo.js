
const BASE = process.env.BASE_URL || 'http://localhost:3000';
const PASSWORD = 'Password123';
let n = 0;

function hideToken(key, value) {
  if (key === 'token') {
    return value.slice(0, 20) + '...';
  }
  return value;
}

async function call(title, method, path, options) {
  options = options || {};
  const headers = { 'Content-Type': 'application/json' };
  if (options.token) {
    headers.Authorization = 'Bearer ' + options.token;
  }

  const res = await fetch(BASE + '/api' + path, {
    method: method,
    headers: headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch (e) {
    json = text;
  }

  n = n + 1;
  console.log('\n### ' + n + '. ' + title);
  console.log('> ' + method + ' /api' + path + (options.body ? '  ' + JSON.stringify(options.body) : ''));
  console.log('< ' + res.status + ' ' + res.statusText);
  if (json) {
    const lines = JSON.stringify(json, hideToken, 2).split('\n');
    console.log(lines.slice(0, 28).join('\n'));
    if (lines.length > 28) {
      console.log('  ...(truncated)');
    }
  }
  return json;
}

async function login(email) {
  const result = await call('Log in as ' + email, 'POST', '/auth/login', { body: { email: email, password: PASSWORD } });
  return result.token;
}

async function main() {
  console.log('Demo against ' + BASE);

  await call('Register a new account (role is forced to member)', 'POST', '/auth/register',
    { body: { name: 'Sara Newcomer', email: 'sara' + Date.now() + '@example.com', password: 'Secret123', role: 'admin' } });
  await call('Invalid registration is rejected', 'POST', '/auth/register', { body: { name: 'S', email: 'nope', password: '123' } });
  await call('Wrong password', 'POST', '/auth/login', { body: { email: 'sanjay@example.com', password: 'WrongPass1' } });
  await call('Protected route without a token', 'GET', '/projects');

  const sanjay = await login('sanjay@example.com');
  const adonai = await login('adonai@example.com');
  const nanbon = await login('nanbon@example.com');

  const projects = await call('Member lists the projects he participates in', 'GET', '/projects', { token: sanjay });
  const web = projects.data[0]._id;
  await call('Member cannot create a project (role check)', 'POST', '/projects', { token: sanjay, body: { name: 'Hack', key: 'HACK' } });

  const issue = await call('Member reports an issue', 'POST', '/projects/' + web + '/issues',
    { token: sanjay, body: { title: 'Search page is slow', description: 'Takes 8 seconds to load' } });
  const id = issue.data._id;
  await call('Invalid issue is rejected (400)', 'POST', '/projects/' + web + '/issues', { token: sanjay, body: { title: 'x', priority: 'urgent' } });
  await call('Member may not set priority (403)', 'PATCH', '/issues/' + id, { token: sanjay, body: { priority: 'critical' } });
  await call('Member comments on the issue', 'POST', '/issues/' + id + '/comments', { token: sanjay, body: { body: 'Seen on Chrome and Firefox.' } });

  const found = await call('Project manager looks up users', 'GET', '/users?q=matteo', { token: adonai });
  const matteo = found.data[0]._id;
  await call('Manager assigns the issue and sets priority/status', 'PATCH', '/issues/' + id,
    { token: adonai, body: { assignee: matteo, priority: 'high', status: 'in_progress' } });
  await call('Filter issues by label name and status', 'GET', '/issues?label=bug&status=open', { token: sanjay });
  await call('Relationship endpoint: issues of a project filtered by assignee', 'GET', '/projects/' + web + '/issues?assignee=unassigned&limit=3', { token: adonai });
  await call('Text search', 'GET', '/issues?q=search', { token: sanjay });

  const matteoToken = await login('matteo@example.com');
  await call('Another member cannot delete the issue (ownership)', 'DELETE', '/issues/' + id, { token: matteoToken });
  await call('Reporter deletes his issue', 'DELETE', '/issues/' + id, { token: sanjay });
  await call('Deleted issue is gone', 'GET', '/issues/' + id, { token: sanjay });
  await call('Member cannot list users (403)', 'GET', '/users', { token: sanjay });
  await call('Admin lists users by role', 'GET', '/users?role=project_manager', { token: nanbon });

  console.log('\nDemo finished.');
}

main().catch(function (e) {
  console.error('Demo failed:', e.message);
  process.exit(1);
});