require('dotenv').config();
const db = require('../config/db');

async function syncAllToTurso() {
  console.log('🔄 Sincronizando Base de Datos con Turso Cloud...');
  const turso = await db.getTursoClient();

  if (!turso) {
    console.error('❌ No se pudo conectar a Turso. Revisa TURSO_DATABASE_URL.');
    process.exit(1);
  }

  // 1. Asegurar tablas
  await turso.batch([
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

  // 2. Cargar lista real de 24 estudiantes
  const fs = require('fs');
  const path = require('path');
  const students = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/students_5to.json'), 'utf8'));

  console.log(`📋 Insertando/Actualizando ${students.length} estudiantes reales de 5to Grado en Turso...`);

  for (const s of students) {
    await turso.execute({
      sql: `INSERT INTO flyers_students (id, first_name, last_name, grade, username, assigned_exam_id)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
            first_name = excluded.first_name,
            last_name = excluded.last_name,
            grade = excluded.grade,
            username = excluded.username,
            assigned_exam_id = excluded.assigned_exam_id`,
      args: [s.id, s.firstName, s.lastName, s.grade, s.username, s.assignedExamId || 1]
    });
  }

  // 3. Verificar total en Turso
  const res = await turso.execute('SELECT COUNT(*) as count FROM flyers_students');
  console.log(`✅ ¡Sincronización completada! Estudiantes en Turso Cloud: ${res.rows[0].count}`);
  process.exit(0);
}

syncAllToTurso().catch(err => {
  console.error('❌ Error en sincronización:', err);
  process.exit(1);
});
