const fs = require('fs');
const path = require('path');

// ============================================================
// Motor de Base de Datos Cambridge Flyers A2 — Turso Cloud (libSQL)
// Instancia dedicada: libsql://flyers-itemt.aws-us-east-1.turso.io
// Tablas dedicadas: flyers_students, flyers_progress, flyers_submissions
// ============================================================

let _tursoClient = null;
let _initPromise = null;

async function getTursoClient() {
  if (_tursoClient) return _tursoClient;
  if (_initPromise) return _initPromise;

  const tursoUrl = process.env.TURSO_DATABASE_URL || 'libsql://flyers-itemt.aws-us-east-1.turso.io';
  const tursoToken = process.env.TURSO_AUTH_TOKEN || 'eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3ODY3MDk2MTIsImlkIjoiMDFhMDAwMzEtMDQwMS03OTgyLTgwY2MtZDk1MzU0ZGNkMDBmIiwia2lkIjoidkNadHFCTjZpbnF5dFZiS0F1NW5ndnlTdUZjS3ZzMElFYjJJeHRZTXNFVSIsInJpZCI6IjliYTQ4MjIxLWIwM2ItNGE5Zi1hZmJjLTE3OWU1YzJhMDdhMCJ9.raB-zIxkGZp8PSWGSWX05lBRLtyj2Mq5lm_eHFly1_9rgIGNThymlc2ZqCb7ux-bZskQFWhVuhsdgE1wikEWBg';

  if (!tursoUrl) return null;

  _initPromise = (async () => {
    try {
      const { createClient } = require('@libsql/client');
      const client = createClient({
        url: tursoUrl,
        authToken: tursoToken || undefined
      });

      // Crear tablas para Flyers
      await client.batch([
        {
          sql: `CREATE TABLE IF NOT EXISTS flyers_students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            first_name TEXT NOT NULL,
            last_name TEXT NOT NULL,
            grade TEXT NOT NULL,
            username TEXT UNIQUE,
            assigned_exam_id INTEGER DEFAULT 1,
            last_login_at TEXT,
            created_at TEXT DEFAULT (datetime('now'))
          )`,
          args: []
        },
        {
          sql: `CREATE TABLE IF NOT EXISTS flyers_progress (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            exam_id INTEGER NOT NULL,
            raw_answers_json TEXT NOT NULL DEFAULT '{}',
            status TEXT DEFAULT 'in_progress',
            updated_at TEXT DEFAULT (datetime('now')),
            UNIQUE(username, exam_id)
          )`,
          args: []
        },
        {
          sql: `CREATE TABLE IF NOT EXISTS flyers_submissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            exam_id INTEGER NOT NULL,
            auto_score INTEGER DEFAULT 0,
            max_auto_score INTEGER DEFAULT 50,
            raw_answers_json TEXT NOT NULL DEFAULT '{}',
            status TEXT DEFAULT 'submitted',
            submitted_at TEXT DEFAULT (datetime('now'))
          )`,
          args: []
        },
        {
          sql: `CREATE UNIQUE INDEX IF NOT EXISTS idx_flyers_submissions_unique ON flyers_submissions(username, exam_id)`,
          args: []
        }
      ], 'write');

      _tursoClient = client;
      console.log('✅ Turso (libSQL Cloud) conectado para Flyers A2.');

      // Sincronizar estudiantes reales de 5to Grado
      const initial = getInitialStudents();
      for (const s of initial) {
        await client.execute({
          sql: `INSERT INTO flyers_students (id, first_name, last_name, grade, username, assigned_exam_id)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                first_name = excluded.first_name,
                last_name = excluded.last_name,
                grade = excluded.grade,
                username = excluded.username,
                assigned_exam_id = excluded.assigned_exam_id`,
          args: [s.id, s.firstName, s.lastName, s.grade, s.username, s.assignedExamId || 1]
        }).catch(e => console.error('Sync student error:', e.message));
      }

      const realUsernames = initial.map(s => `'${s.username}'`).join(',');
      if (realUsernames.length > 0) {
        await client.execute(`DELETE FROM flyers_students WHERE username NOT IN (${realUsernames})`).catch(e => {});
      }

      return _tursoClient;
    } catch (err) {
      _initPromise = null;
      console.error('❌ Error conectando a Turso DB para Flyers:', err.message);
      throw err;
    }
  })();

  return _initPromise;
}

const LOCAL_JSON_PATH = path.join(__dirname, '../data/flyers_local_dev.json');

function getInitialStudents() {
  try {
    const p = path.join(__dirname, '../data/students_5to.json');
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch (e) {}
  return [];
}

function loadLocalStore() {
  try {
    if (fs.existsSync(LOCAL_JSON_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(LOCAL_JSON_PATH, 'utf8'));
      if (parsed && Array.isArray(parsed.students)) return parsed;
    }
  } catch (e) {}
  return { students: getInitialStudents(), progress: {}, submissions: [] };
}

function saveLocalStore(data) {
  try {
    fs.writeFileSync(LOCAL_JSON_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {
    console.warn('⚠️ No se pudo guardar el store local:', e.message);
  }
}

async function fetchStore() {
  const client = await getTursoClient().catch(() => null);

  if (client) {
    try {
      const [resStudents, resProgress, resSubmissions] = await Promise.all([
        client.execute('SELECT * FROM flyers_students ORDER BY grade ASC, last_name ASC'),
        client.execute('SELECT * FROM flyers_progress'),
        client.execute('SELECT * FROM flyers_submissions')
      ]);

      const students = resStudents.rows.map(r => ({
        id: Number(r.id),
        firstName: r.first_name,
        lastName: r.last_name,
        grade: r.grade,
        username: r.username,
        assignedExamId: Number(r.assigned_exam_id) || 1,
        lastLogin: r.last_login_at
      }));

      const progress = {};
      resProgress.rows.forEach(r => {
        const key = `${r.username}_${r.exam_id}`;
        try {
          progress[key] = {
            answers: JSON.parse(r.raw_answers_json || '{}'),
            updatedAt: r.updated_at,
            status: r.status
          };
        } catch (e) {}
      });

      const submissions = resSubmissions.rows.map(r => {
        let answers = {};
        try { answers = JSON.parse(r.raw_answers_json || '{}'); } catch (e) {}
        return {
          id: Number(r.id),
          username: r.username,
          examId: Number(r.exam_id),
          autoScore: Number(r.auto_score),
          maxAutoScore: Number(r.max_auto_score) || 50,
          answers,
          submittedAt: r.submitted_at,
          status: r.status
        };
      });

      return { students, progress, submissions };
    } catch (err) {
      console.error('❌ Error leyendo datos de Turso:', err.message);
      throw err;
    }
  }

  return loadLocalStore();
}

async function saveStore(data) {
  const client = await getTursoClient().catch(() => null);
  if (!client) {
    saveLocalStore(data);
  }
}

global._flyersLock = global._flyersLock || Promise.resolve();

async function withLock(fn) {
  let release;
  const acquired = new Promise(r => { release = r; });
  const prev = global._flyersLock;
  global._flyersLock = acquired;
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

if (process.env.TURSO_DATABASE_URL || true) {
  getTursoClient().catch(err => {
    console.error('❌ Fallo en inicialización inicial de Turso (Flyers):', err.message);
  });
}

module.exports = { fetchStore, saveStore, withLock, getTursoClient };
