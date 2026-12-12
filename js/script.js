// Data (arrays/objects, saved in localStorage)
const seed = {
  users: [
    { id: 1, role: 'Admin', name: 'Admin', email: 'admin@school.com', password: 'admin123' },
    { id: 2, role: 'Teacher', name: 'Ms. Priya', email: 'teacher@school.com', password: 'teach123', info: 'Maths, Class 5' },
    { id: 3, role: 'Parent', name: 'Mr. Kumar', email: 'parent@school.com', password: 'parent123', info: '9876543210', studentId: 1 }
  ],
  students: [{ id: 1, name: 'Anu Kumar', cls: '5' }],
  grades: [{ studentId: 1, subject: 'Maths', score: 88, feedback: 'Good work' }],
  attendance: [{ studentId: 1, date: '2026-12-10', status: 'Present' }],
  fees: [{ id: 1, studentId: 1, title: 'Term 2 fee', amount: 12000, due: '2026-12-20', status: 'Due' }],
  messages: [{ from: 2, to: 3, text: 'Anu did well in the test.', date: '2026-12-10' }],
  events: [{ title: 'Annual Day', date: '2026-12-22', details: 'School auditorium, 10 AM' }],
  meetings: []
};
let db = JSON.parse(localStorage.getItem('ptc')) || seed;
let me = db.users.find(u => u.id == sessionStorage.getItem('ptcUser'));

const $ = s => document.querySelector(s);
const save = () => localStorage.setItem('ptc', JSON.stringify(db));
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const today = () => new Date().toLocaleDateString('en-CA');
const userName = id => db.users.find(u => u.id == id)?.name || 'Removed user';
const student = id => db.students.find(s => s.id == id)?.name || '-';
const mine = list => me.role === 'Parent' ? list.filter(x => x.studentId == me.studentId) : list;
const myMessages = () => db.messages.filter(m => me.role === 'Admin' || m.from == me.id || m.to == me.id);
const myMeetings = () => db.meetings.filter(m => me.role === 'Admin' || m.by == me.id || m.with == me.id);

// UI helpers
const table = (heads, rows) => rows.length
  ? `<div class="table"><table><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`
  : '<p>Nothing here yet.</p>';
const input = (name, label, type = 'text') => `<input name="${name}" type="${type}" placeholder="${label}" aria-label="${label}" required>`;
const select = (name, opts) => `<select name="${name}" aria-label="${name}" required>${opts.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select>`;
const form = (id, fields, btn) => `<form data-form="${id}">${fields}<button>${btn}</button></form>`;
const studentSelect = () => select('studentId', db.students.map(s => [s.id, s.name]));
const contacts = () => db.users.filter(u => u.id !== me.id).map(u => [u.id, `${u.name} (${u.role})`]);

const pages = {
  login: () => `<h1>Welcome back</h1>
    ${form('login', input('email', 'Email', 'email') + input('password', 'Password', 'password'), 'Log in')}
    <p>Demo: admin@school.com / admin123, teacher@school.com / teach123, parent@school.com / parent123</p>
    <h2>Parent registration</h2>
    ${form('parent', input('name', 'Parent name') + input('email', 'Email', 'email') + input('password', 'Password', 'password') + input('info', 'Phone', 'tel') + input('child', 'Child name') + input('cls', 'Class') + select('pref', [['Email', 'Prefer email'], ['Phone', 'Prefer phone']]), 'Register parent')}
    <h2>Teacher registration</h2>
    ${form('teacher', input('name', 'Teacher name') + input('email', 'Email', 'email') + input('password', 'Password', 'password') + input('info', 'Subjects and classes') + input('availability', 'Availability'), 'Register teacher')}`,

  dashboard: () => `<h1>Hello, ${esc(me.name)}</h1><div class="grid">
    ${[['Messages', myMessages().length], ['Meetings', myMeetings().length], ['Events', db.events.length],
       me.role === 'Admin' ? ['Users', db.users.length] : ['Fees due', mine(db.fees).filter(f => f.status === 'Due').length]]
      .map(([t, n]) => `<div class="stat">${t}<b>${n}</b></div>`).join('')}</div>
    <h2>Recent announcements</h2>${table(['Title', 'Date', 'Details'], db.events.slice(-3).map(e => [esc(e.title), e.date, esc(e.details)]))}`,

  students: () => `<h1>Student profiles</h1>${table(['Name', 'Class', 'Average', 'Attendance', 'Behaviour'],
    db.students.filter(s => me.role !== 'Parent' || s.id == me.studentId).map(s => {
      const g = db.grades.filter(x => x.studentId == s.id), a = db.attendance.filter(x => x.studentId == s.id);
      return [esc(s.name), esc(s.cls),
        g.length ? Math.round(g.reduce((t, x) => t + +x.score, 0) / g.length) + '%' : '-',
        a.length ? Math.round(a.filter(x => x.status === 'Present').length / a.length * 100) + '%' : '-',
        esc(s.behaviour || 'Good')];
    }))}`,

  progress: () => `<h1>Academic progress</h1>
    ${me.role !== 'Parent' ? form('grade', studentSelect() + input('subject', 'Subject or test') + input('score', 'Score out of 100', 'number') + input('feedback', 'Feedback'), 'Add grade') : ''}
    ${table(['Student', 'Subject', 'Score', 'Feedback'], mine(db.grades).map(g => [esc(student(g.studentId)), esc(g.subject), esc(g.score), esc(g.feedback)]))}`,

  attendance: () => `<h1>Attendance</h1>
    ${me.role !== 'Parent' ? form('attend', studentSelect() + input('date', 'Date', 'date') + select('status', [['Present', 'Present'], ['Absent', 'Absent']]), 'Mark attendance') : ''}
    ${table(['Student', 'Date', 'Status'], mine(db.attendance).map(a => [esc(student(a.studentId)), a.date, a.status]))}`,

  messages: () => {
    const row = (m, other) => [esc(userName(other)), esc(m.text), m.date];
    return `<h1>Messages</h1>${form('message', select('to', contacts()) + input('text', 'Type your message'), 'Send message')}
      <h2>Inbox</h2>${table(['From', 'Message', 'Date'], db.messages.filter(m => m.to == me.id).map(m => row(m, m.from)))}
      <h2>Outbox</h2>${table(['To', 'Message', 'Date'], db.messages.filter(m => m.from == me.id).map(m => row(m, m.to)))}
      ${me.role === 'Admin' ? '<h2>All communication</h2>' + table(['From', 'To', 'Message'], db.messages.map(m => [esc(userName(m.from)), esc(userName(m.to)), esc(m.text)])) : ''}`;
  },

  fees: () => `<h1>Fees and payment history</h1>
    ${me.role === 'Admin' ? form('fee', studentSelect() + input('title', 'Fee name') + input('amount', 'Amount', 'number') + input('due', 'Due date', 'date'), 'Add fee') : ''}
    ${table(['Student', 'Fee', 'Amount', 'Due date', 'Status'], mine(db.fees).map(f => [esc(student(f.studentId)), esc(f.title), '₹' + esc(f.amount), f.due,
      f.status === 'Due' && me.role === 'Parent' ? `<button data-pay="${f.id}">Pay now</button>` : f.status]))}`,

  events: () => `<h1>Events and announcements</h1>
    ${me.role !== 'Parent' ? form('event', input('title', 'Title') + input('date', 'Date', 'date') + input('details', 'Details'), 'Post announcement') : ''}
    ${table(['Title', 'Date', 'Details'], db.events.map(e => [esc(e.title), e.date, esc(e.details)]))}`,

  meetings: () => `<h1>Meeting scheduler</h1>
    ${form('meeting', select('with', contacts()) + input('date', 'Date', 'date') + input('time', 'Time', 'time') + input('topic', 'Topic'), 'Schedule meeting')}
    ${table(['By', 'With', 'Date', 'Time', 'Topic'], myMeetings().map(m => [esc(userName(m.by)), esc(userName(m.with)), m.date, m.time, esc(m.topic)]))}`,

  reports: () => `<h1>Reports</h1><p>${myMessages().length} messages, ${mine(db.attendance).length} attendance records.</p>
    <button data-csv>Download CSV</button>${pages.students().replace('Student profiles', 'Student progress')}`,

  users: () => `<h1>Manage users</h1>${table(['Name', 'Role', 'Email', 'Details', 'Action'],
    db.users.map(u => [esc(u.name), u.role, esc(u.email), esc(u.info), u.id === me.id ? '-' : `<button data-remove="${u.id}">Remove</button>`]))}`
};

function render() {
  let page = location.hash.slice(1) || 'dashboard';
  if (!me) page = 'login';
  else if (!pages[page] || page === 'login' || (page === 'users' && me.role !== 'Admin')) page = 'dashboard';
  const links = me ? Object.keys(pages).filter(p => p !== 'login' && (p !== 'users' || me.role === 'Admin')) : [];
  $('#nav').innerHTML = links.map(p => `<a href="#${p}" class="${p === page ? 'active' : ''}">${p[0].toUpperCase() + p.slice(1)}</a>`).join('') + (me ? '<a href="#" data-logout>Log out</a>' : '');
  $('#nav').classList.remove('open');
  $('#app').innerHTML = pages[page]();
}

function toast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.add('show');
  setTimeout(() => $('#toast').classList.remove('show'), 2500);
}

function login(user) {
  me = user;
  sessionStorage.setItem('ptcUser', user.id);
  location.hash = 'dashboard';
  render();
}

document.addEventListener('submit', e => {
  e.preventDefault();
  const type = e.target.dataset.form;
  const d = Object.fromEntries(new FormData(e.target));

  if (type === 'login') {
    const user = db.users.find(u => u.email === d.email && u.password === d.password);
    return user ? login(user) : toast('Wrong email or password');
  }
  if (type === 'parent' || type === 'teacher') {
    if (db.users.some(u => u.email === d.email)) return toast('This email is already registered');
    const user = { ...d, id: Date.now(), role: type === 'parent' ? 'Parent' : 'Teacher' };
    if (type === 'parent') {
      user.studentId = user.id;
      db.students.push({ id: user.id, name: d.child, cls: d.cls });
    }
    db.users.push(user);
    save();
    return login(user);
  }

  const lists = { grade: 'grades', attend: 'attendance', message: 'messages', fee: 'fees', event: 'events', meeting: 'meetings' };
  const extra = { message: { from: me.id, date: today() }, fee: { id: Date.now(), status: 'Due' }, meeting: { by: me.id } };
  db[lists[type]].push({ ...d, ...extra[type] });
  save();
  render();
  toast('Saved');
});

document.addEventListener('click', e => {
  const t = e.target;
  if (t.dataset.pay) {
    db.fees.find(f => f.id == t.dataset.pay).status = 'Paid on ' + today();
    save(); render(); toast('Payment successful (demo)');
  }
  if (t.dataset.remove && confirm('Remove this user?')) {
    db.users = db.users.filter(u => u.id != t.dataset.remove);
    save(); render();
  }
  if ('logout' in t.dataset) {
    e.preventDefault();
    me = null;
    sessionStorage.removeItem('ptcUser');
    location.hash = '';
    render();
  }
  if ('csv' in t.dataset) {
    const rows = [['Student', 'Subject', 'Score'], ...mine(db.grades).map(g => [student(g.studentId), g.subject, g.score])];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' }));
    a.download = 'report.csv';
    a.click();
  }
});

$('#menuBtn').onclick = () => $('#nav').classList.toggle('open');
$('#themeBtn').onclick = () => localStorage.setItem('ptcDark', document.body.classList.toggle('dark'));
document.body.classList.toggle('dark', localStorage.getItem('ptcDark') === 'true');
window.addEventListener('hashchange', render);
render();
