require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { MONGO_URI, JWT_SECRET, PORT = 3000 } = process.env;
if (!MONGO_URI || !JWT_SECRET) throw new Error('Set MONGO_URI and JWT_SECRET in .env');

const { Schema } = mongoose;
const model = (name, shape) => mongoose.model(name, new Schema(shape, { timestamps: true }));
const ref = to => ({ type: Schema.Types.ObjectId, ref: to, required: true });
const text = max => ({ type: String, required: true, trim: true, maxlength: max });
const User = model('User', { name: text(40), email: { ...text(100), unique: true, lowercase: true }, password: String });
const Post = model('Post', { title: text(150), body: text(20000), author: ref('User') });
const Comment = model('Comment', { text: text(1000), post: ref('Post'), author: ref('User') });

const app = express();
app.use(express.json());
app.use(express.static('public'));

const wrap = fn => (req, res) => fn(req, res).catch(e => res.status(e.status || 400).json({ error: e.message }));
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const auth = (req, res, next) => {
  try {
    req.userId = jwt.verify((req.headers.authorization || '').split(' ')[1], JWT_SECRET).id;
    next();
  } catch { res.status(401).json({ error: 'Please log in.' }); }
};
const session = u => ({ id: u.id, token: jwt.sign({ id: u.id }, JWT_SECRET, { expiresIn: '7d' }) });
const email = b => String(b.email || '').trim().toLowerCase();

app.post('/api/register', wrap(async (req, res) => {
  const password = String(req.body.password || '');
  if (!email(req.body).includes('@') || password.length < 6) fail(400, 'Use a valid email and 6+ character password.');
  if (await User.exists({ email: email(req.body) })) fail(409, 'That email already has an account.');
  res.json(session(await User.create({ name: req.body.name, email: email(req.body), password: await bcrypt.hash(password, 10) })));
}));
app.post('/api/login', wrap(async (req, res) => {
  const u = await User.findOne({ email: email(req.body) });
  if (!u || !(await bcrypt.compare(String(req.body.password || ''), u.password))) fail(401, 'Wrong email or password.');
  res.json(session(u));
}));

// Authorization: only the author may change their own post
async function ownPost(req) {
  const post = await Post.findById(req.params.id);
  if (!post) fail(404, 'Post not found.');
  if (String(post.author) !== req.userId) fail(403, 'You can only change your own posts.');
  return post;
}
app.get('/api/posts', wrap(async (req, res) =>
  res.json(await Post.find().populate('author', 'name').sort('-createdAt'))));
app.get('/api/posts/:id', wrap(async (req, res) => {
  const post = await Post.findById(req.params.id).populate('author', 'name');
  if (!post) fail(404, 'Post not found.');
  const comments = await Comment.find({ post: post._id }).populate('author', 'name').sort('createdAt');
  res.json({ post, comments });
}));
app.post('/api/posts', auth, wrap(async (req, res) =>
  res.json(await Post.create({ title: req.body.title, body: req.body.body, author: req.userId }))));
app.put('/api/posts/:id', auth, wrap(async (req, res) => {
  const post = await ownPost(req);
  post.set({ title: req.body.title, body: req.body.body });
  res.json(await post.save());
}));
app.delete('/api/posts/:id', auth, wrap(async (req, res) => {
  const post = await ownPost(req);
  await Comment.deleteMany({ post: post._id });
  await post.deleteOne();
  res.json({ ok: true });
}));
app.post('/api/posts/:id/comments', auth, wrap(async (req, res) => {
  if (!(await Post.exists({ _id: req.params.id }))) fail(404, 'Post not found.');
  res.json(await Comment.create({ text: req.body.text, post: req.params.id, author: req.userId }));
}));
app.delete('/api/comments/:id', auth, wrap(async (req, res) => {
  const c = await Comment.findById(req.params.id).populate('post');
  if (!c) fail(404, 'Comment not found.');
  if (![String(c.author), String(c.post.author)].includes(req.userId)) fail(403, 'Not allowed.');
  await c.deleteOne();
  res.json({ ok: true });
}));

mongoose.connect(MONGO_URI).then(() =>
  app.listen(PORT, () => console.log(`InkWave running at http://localhost:${PORT}`)));
