import express from 'express';
import cors from 'cors';
import fs from 'fs';
import initSqlJs from 'sql.js';
import bcrypt from 'bcrypt';
import session from 'express-session';
import { v4 as uuidv4 } from 'uuid';

const app = express();
const DB_FILE = 'expenses.db';
let db;

const initDB = async () => {
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_FILE)) {
    const buffer = fs.readFileSync(DB_FILE);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      date TEXT NOT NULL
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS budget (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      month TEXT NOT NULL,
      UNIQUE(user_id, month)
    )
  `);
  saveDB();
};

const saveDB = () => {
  const data = db.export();
  fs.writeFileSync(DB_FILE, data);
};

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    secure: false,
    sameSite: 'lax'
  }
}));

const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};

app.post('/api/auth/register', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  const existing = db.exec('SELECT id FROM users WHERE email = ?', [email]);
  if (existing[0]) return res.status(400).json({ error: 'Email already exists' });

  const hash = await bcrypt.hash(password, 10);
  db.run('INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, ?)',
    [email, hash, new Date().toISOString()]);
  saveDB();

  const result = db.exec('SELECT id FROM users WHERE email = ?', [email]);
  const userId = result[0].values[0][0];
  req.session.userId = userId;
  res.json({ id: userId, email });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const result = db.exec('SELECT id, password_hash FROM users WHERE email = ?', [email]);
  if (!result[0]) return res.status(401).json({ error: 'Invalid credentials' });

  const [id, hash] = result[0].values[0];
  const valid = await bcrypt.compare(password, hash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

  req.session.userId = id;
  res.json({ id, email });
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

app.get('/api/auth/me', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
  const result = db.exec('SELECT id, email FROM users WHERE id = ?', [req.session.userId]);
  if (!result[0]) return res.status(401).json({ error: 'User not found' });
  const [id, email] = result[0].values[0];
  res.json({ id, email });
});

app.get('/api/transactions', requireAuth, (req, res) => {
  const result = db.exec('SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC', [req.session.userId]);
  const rows = result[0] ? result[0].values.map(row => ({
    id: row[0], type: row[2], amount: row[3], category: row[4], description: row[5], date: row[6]
  })) : [];
  res.json(rows);
});

app.post('/api/transactions', requireAuth, (req, res) => {
  const { type, amount, category, description, date } = req.body;
  db.run('INSERT INTO transactions (user_id, type, amount, category, description, date) VALUES (?, ?, ?, ?, ?, ?)',
    [req.session.userId, type, amount, category, description, date]);
  saveDB();
  const result = db.exec('SELECT last_insert_rowid()');
  res.json({ id: result[0].values[0][0] });
});

app.delete('/api/transactions/:id', requireAuth, (req, res) => {
  db.run('DELETE FROM transactions WHERE id = ? AND user_id = ?', [req.params.id, req.session.userId]);
  saveDB();
  res.json({ success: true });
});

app.get('/api/budget', requireAuth, (req, res) => {
  const month = req.query.month;
  const result = db.exec('SELECT * FROM budget WHERE user_id = ? AND month = ?', [req.session.userId, month]);
  const budget = result[0] ? { amount: result[0].values[0][2] } : { amount: 0 };
  res.json(budget);
});

app.post('/api/budget', requireAuth, (req, res) => {
  const { amount, month } = req.body;
  db.run('INSERT OR REPLACE INTO budget (user_id, amount, month) VALUES (?, ?, ?)',
    [req.session.userId, amount, month]);
  saveDB();
  res.json({ success: true });
});

initDB().then(() => {
  app.listen(3001, () => console.log('Server running on port 3001'));
});
