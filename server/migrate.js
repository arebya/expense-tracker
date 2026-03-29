import fs from 'fs';
import initSqlJs from 'sql.js';

const DB_FILE = 'expenses.db';
const BACKUP_FILE = 'expenses.db.backup';

(async () => {
  const SQL = await initSqlJs();

  // Backup
  if (fs.existsSync(DB_FILE)) {
    fs.copyFileSync(DB_FILE, BACKUP_FILE);
    console.log('✓ Backup created');
  }

  const buffer = fs.existsSync(DB_FILE) ? fs.readFileSync(DB_FILE) : null;
  const db = buffer ? new SQL.Database(buffer) : new SQL.Database();

  // Check if migration needed
  const transInfo = db.exec('PRAGMA table_info(transactions)');
  const hasUserId = transInfo[0]?.values.some(v => v[1] === 'user_id');

  if (hasUserId) {
    console.log('✓ Database already migrated');
    return;
  }

  console.log('Starting migration...');

  // Rename old tables
  db.run('ALTER TABLE transactions RENAME TO transactions_old');
  db.run('ALTER TABLE budget RENAME TO budget_old');

  // Create new tables with user_id
  db.run(`
    CREATE TABLE transactions (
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
    CREATE TABLE budget (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      month TEXT NOT NULL,
      UNIQUE(user_id, month)
    )
  `);

  console.log('✓ Migration complete');
  console.log('Note: Old data not migrated (no user_id). Tables renamed to *_old');

  const data = db.export();
  fs.writeFileSync(DB_FILE, data);
})();
