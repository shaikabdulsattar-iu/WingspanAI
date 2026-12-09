require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const { MONGO_URI, JWT_SECRET, PORT = 5000 } = process.env;
if (!MONGO_URI || !JWT_SECRET) throw new Error('Set MONGO_URI and JWT_SECRET in .env');

const User = mongoose.model('User', new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'developer', 'company', 'recruiter'], default: 'student' }
}));
const Job = mongoose.model('Job', new mongoose.Schema({
  title: { type: String, required: true },
  company: { type: String, required: true },
  location: String,
  skills: [String],
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}));
const appSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
  status: { type: String, default: 'Applied' }
});
appSchema.index({ user: 1, job: 1 }, { unique: true });
const Application = mongoose.model('Application', appSchema);

const app = express();
app.use(express.json({ limit: '100kb' }));
app.use(express.static('public'));

const wrap = fn => (req, res, next) => fn(req, res).catch(next);
const token = u => jwt.sign({ id: u.id, role: u.role }, JWT_SECRET, { expiresIn: '1d' });
const auth = (...roles) => (req, res, next) => {
  try {
    req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), JWT_SECRET);
  } catch { return res.status(401).json({ error: 'Please log in' }); }
  if (roles.length && !roles.includes(req.user.role)) return res.status(403).json({ error: 'Not allowed' });
  next();
};

app.post('/api/register', wrap(async (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || typeof password !== 'string' || password.length < 8)
    return res.status(400).json({ error: 'Name, email and a password of 8+ characters are required' });
  const u = await User.create({ name, email: String(email), role, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: token(u), role: u.role });
}));
app.post('/api/login', wrap(async (req, res) => {
  const { email, password } = req.body || {};
  const u = await User.findOne({ email: String(email).toLowerCase() });
  if (!u || !(await bcrypt.compare(String(password), u.password)))
    return res.status(401).json({ error: 'Wrong email or password' });
  res.json({ token: token(u), role: u.role });
}));
app.get('/api/jobs', wrap(async (req, res) => res.json(await Job.find().select('-postedBy'))));
app.post('/api/jobs', auth('company', 'recruiter'), wrap(async (req, res) => {
  const { title, company, location, skills } = req.body || {};
  res.status(201).json(await Job.create({ title, company, location, skills, postedBy: req.user.id }));
}));
app.post('/api/jobs/:id/apply', auth('student', 'developer'), wrap(async (req, res) => {
  if (!(await Job.findById(req.params.id))) return res.status(404).json({ error: 'Job not found' });
  res.status(201).json(await Application.create({ user: req.user.id, job: req.params.id }));
}));
app.get('/api/applications', auth('student', 'developer'), wrap(async (req, res) =>
  res.json(await Application.find({ user: req.user.id }).populate('job', 'title company'))));

app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ error: 'Already exists' });
  if (['ValidationError', 'CastError'].includes(err.name)) return res.status(400).json({ error: 'Invalid input' });
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

mongoose.connect(MONGO_URI).then(() =>
  app.listen(PORT, () => console.log(`http://localhost:${PORT}`)));
