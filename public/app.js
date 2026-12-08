const view = document.getElementById('view'), msg = document.getElementById('msg');

// Text is added as text nodes, so posts and comments can never run as HTML
function h(tag, props, ...kids) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
}
const button = (text, fn) => h('button', { type: 'button', textContent: text, onclick: () => act(fn) });
const field = (name, placeholder, type = 'text', value = '') =>
  h(type === 'area' ? 'textarea' : 'input', { name, placeholder, value, required: true,
    ...(type === 'area' ? { rows: 6 } : { type }) });
const form = (label, fields, submit) => h('form', {
  onsubmit: e => { e.preventDefault(); act(() => submit(Object.fromEntries(new FormData(e.target)))); }
}, ...fields, h('button', { textContent: label }));

async function api(url, method = 'GET', body) {
  const res = await fetch('/api/' + url, { method, body: body && JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.token } });
  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 && url !== 'login') { localStorage.clear(); go('login'); }
    throw new Error(data.error);
  }
  return data;
}
async function act(fn) {
  msg.textContent = '';
  try { await fn(); } catch (e) { msg.textContent = e.message; }
}
function go(hash) {
  if (location.hash === '#' + hash) act(render); else location.hash = hash;
}
async function signIn(url, data) {
  const s = await api(url, 'POST', data);
  Object.assign(localStorage, { token: s.token, id: s.id });
  go('home');
}
const byline = x => h('small', { textContent: `${x.author?.name}, ${new Date(x.createdAt).toLocaleDateString()}` });
const editor = (post = {}) => form(post._id ? 'Save changes' : 'Publish',
  [field('title', 'Title', 'text', post.title), field('body', 'Write your story', 'area', post.body)],
  async data => {
    const saved = await api(post._id ? 'posts/' + post._id : 'posts', post._id ? 'PUT' : 'POST', data);
    go('post-' + saved._id);
  });

async function screen(page, id) {
  if (page === 'login') return [
    h('h2', { textContent: 'Log in' }),
    form('Log in', [field('email', 'Email', 'email'), field('password', 'Password', 'password')], d => signIn('login', d)),
    h('h2', { textContent: 'Create account' }),
    form('Sign up', [field('name', 'Name'), field('email', 'Email', 'email'), field('password', 'Password (6+)', 'password')],
      d => signIn('register', d))];
  if (page === 'write') return [editor()];
  if (page === 'edit') return [editor((await api('posts/' + id)).post)];
  if (page === 'post') {
    const { post, comments } = await api('posts/' + id);
    const mine = post.author?._id === localStorage.id;
    return [
      h('article', {}, h('h2', { textContent: post.title }), byline(post),
        h('p', { className: 'body', textContent: post.body }),
        ...(mine ? [button('Edit', () => go('edit-' + id)), ' ', button('Delete', async () => {
          if (confirm('Delete this post?')) { await api('posts/' + id, 'DELETE'); go('home'); }
        })] : [])),
      h('h2', { textContent: `Comments (${comments.length})` }),
      localStorage.token
        ? form('Post comment', [field('text', 'Add a comment')], async d => {
            await api(`posts/${id}/comments`, 'POST', d); await render();
          })
        : button('Log in to comment', () => go('login')),
      ...comments.map(c => h('article', {}, byline(c), h('p', { className: 'body', textContent: c.text }),
        ...(mine || c.author?._id === localStorage.id
          ? [button('Delete comment', async () => { await api('comments/' + c._id, 'DELETE'); await render(); })] : [])))];
  }
  const posts = await api('posts');
  if (!posts.length) return [h('p', { textContent: 'No posts yet. Log in and write the first one.' })];
  return posts.map(p => h('article', {}, h('h2', { textContent: p.title }), byline(p),
    h('p', { className: 'body', textContent: p.body.length > 160 ? p.body.slice(0, 160) + '…' : p.body }),
    button('Read and comment', () => go('post-' + p._id))));
}

async function render() {
  const [page, id] = location.hash.slice(1).split('-');
  const nav = document.querySelector('nav');
  nav.replaceChildren(nav.firstElementChild, button('Home', () => go('home')),
    ...(localStorage.token
      ? [button('Write', () => go('write')), button('Log out', () => { localStorage.clear(); go('home'); })]
      : [button('Log in', () => go('login'))]));
  view.replaceChildren(...await screen(page, id));
}
onhashchange = () => act(render);
act(render);
