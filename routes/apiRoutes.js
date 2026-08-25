const express = require('express');
const router = express.Router();
const db = require('../config/db');
const fs = require('fs');
const path = require('path');

function loadExamData(examId) {
  const p = path.join(__dirname, `../data/exams/test${examId}.json`);
  if (fs.existsSync(p)) {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  }
  return null;
}

// Normalización avanzada para respuestas de texto libre
function normalizeAnswer(str) {
  if (!str) return '';
  let clean = String(str).trim().toLowerCase();
  clean = clean.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // quitar tildes
  clean = clean.replace(/[\s.,!?;:'"/\-\\_()+]+/g, ' ').trim(); // quitar puntuación
  return clean;
}

// ────────────────────────────────────────────────────────
// GET /api/students/list
// ────────────────────────────────────────────────────────
router.get('/students/list', async (req, res) => {
  try {
    const store = await db.fetchStore();
    res.json({ success: true, students: store.students });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al cargar lista de alumnos.' });
  }
});

// ────────────────────────────────────────────────────────
// POST /api/students/login
// ────────────────────────────────────────────────────────
router.post('/students/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Ingresa tu usuario y contraseña.' });
    }

    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim().toLowerCase();

    const store = await db.fetchStore();
    const student = store.students.find(s => s.username === cleanUser);

    if (!student || cleanPass !== student.username) {
      return res.status(401).json({ success: false, message: 'Usuario o contraseña incorrectos.' });
    }

    const nowIso = new Date().toISOString();
    const turso = await db.getTursoClient().catch(() => null);
    if (turso) {
      await turso.execute({
        sql: 'UPDATE flyers_students SET last_login_at = ? WHERE username = ?',
        args: [nowIso, cleanUser]
      }).catch(e => console.error('Error actualizando last_login:', e.message));
    }

    res.json({
      success: true,
      student: {
        id: student.id,
        firstName: student.firstName,
        lastName: student.lastName,
        fullName: `${student.firstName} ${student.lastName}`,
        grade: student.grade,
        username: student.username,
        assignedExamId: student.assignedExamId || 1
      }
    });
  } catch (err) {
    console.error('Error en login:', err.message);
    res.status(500).json({ success: false, message: 'Error en el servidor al iniciar sesión.' });
  }
});

// ────────────────────────────────────────────────────────
// GET /api/exams/:id
// ────────────────────────────────────────────────────────
router.get('/exams/:id', (req, res) => {
  const examId = parseInt(req.params.id) || 1;
  if (examId < 1 || examId > 3) {
    return res.status(400).json({ success: false, message: 'ID de examen inválido.' });
  }
  const exam = loadExamData(examId);
  if (!exam) {
    return res.status(404).json({ success: false, message: 'Examen no encontrado.' });
  }
  res.json({ success: true, exam });
});

// ────────────────────────────────────────────────────────
// GET /api/progress/:username/:examId
// ────────────────────────────────────────────────────────
router.get('/progress/:username/:examId', async (req, res) => {
  try {
    const username = req.params.username.trim().toLowerCase();
    const examId = parseInt(req.params.examId);

    const turso = await db.getTursoClient().catch(() => null);
    if (turso) {
      // 1. Revisar si ya fue entregado
      const resSub = await turso.execute({
        sql: 'SELECT * FROM flyers_submissions WHERE username = ? AND exam_id = ? LIMIT 1',
        args: [username, examId]
      });

      if (resSub.rows.length > 0) {
        const row = resSub.rows[0];
        let answers = {};
        try { answers = JSON.parse(row.raw_answers_json || '{}'); } catch (e) {}
        return res.json({
          success: true,
          status: 'submitted',
          submission: {
            id: Number(row.id),
            username: row.username,
            examId: Number(row.exam_id),
            autoScore: Number(row.auto_score),
            maxAutoScore: Number(row.max_auto_score) || 50,
            answers,
            submittedAt: row.submitted_at,
            status: row.status
          },
          answers
        });
      }

      // 2. Revisar si tiene progreso guardado
      const resProg = await turso.execute({
        sql: 'SELECT * FROM flyers_progress WHERE username = ? AND exam_id = ? LIMIT 1',
        args: [username, examId]
      });

      if (resProg.rows.length > 0) {
        const row = resProg.rows[0];
        let answers = {};
        try { answers = JSON.parse(row.raw_answers_json || '{}'); } catch (e) {}
        return res.json({
          success: true,
          status: row.status || 'in_progress',
          answers
        });
      }

      return res.json({
        success: true,
        status: 'new',
        answers: {}
      });
    }

    // Fallback local
    const store = await db.fetchStore();
    const submissionKey = store.submissions.find(s => s.username === username && s.examId === examId);

    if (submissionKey) {
      return res.json({
        success: true,
        status: 'submitted',
        submission: submissionKey,
        answers: submissionKey.answers || {}
      });
    }

    const progKey = `${username}_${examId}`;
    const prog = store.progress[progKey] || { answers: {}, status: 'in_progress' };

    res.json({
      success: true,
      status: prog.status || 'in_progress',
      answers: prog.answers || {}
    });
  } catch (err) {
    console.error('Error obteniendo progreso:', err.message);
    res.status(500).json({ success: false, message: 'Error al consultar progreso.' });
  }
});

// ────────────────────────────────────────────────────────
// POST /api/progress/save
// ────────────────────────────────────────────────────────
router.post('/progress/save', async (req, res) => {
  try {
    const { username, examId, answers } = req.body;
    if (!username || !examId) {
      return res.status(400).json({ success: false, message: 'Datos incompletos.' });
    }

    const cleanUser = username.trim().toLowerCase();
    const eId = parseInt(examId);
    const answersJson = JSON.stringify(answers || {});
    const nowIso = new Date().toISOString();

    const turso = await db.getTursoClient().catch(() => null);
    if (turso) {
      await turso.execute({
        sql: `INSERT INTO flyers_progress (username, exam_id, raw_answers_json, status, updated_at)
              VALUES (?, ?, ?, 'in_progress', ?)
              ON CONFLICT(username, exam_id) DO UPDATE SET
              raw_answers_json = excluded.raw_answers_json,
              updated_at = excluded.updated_at`,
        args: [cleanUser, eId, answersJson, nowIso]
      });
    } else {
      await db.withLock(async () => {
        const store = await db.fetchStore();
        const key = `${cleanUser}_${eId}`;
        store.progress[key] = {
          answers: answers || {},
          updatedAt: nowIso,
          status: 'in_progress'
        };
        await db.saveStore(store);
      });
    }

    res.json({ success: true, message: 'Progreso guardado correctamente.' });
  } catch (err) {
    console.error('Error al guardar progreso:', err.message);
    res.status(500).json({ success: false, message: 'Error al guardar el progreso.' });
  }
});

// ────────────────────────────────────────────────────────
// Helper: Calculate automatic score for Flyers Reading & Writing (50 max)
// ────────────────────────────────────────────────────────
function gradeExam(exam, userAnswers) {
  let score = 0;
  let maxScore = 0;
  const breakdown = {};

  // Part 1
  if (exam.parts.part1 && exam.parts.part1.questions) {
    exam.parts.part1.questions.forEach(q => {
      maxScore += 1;
      const uAns = normalizeAnswer(userAnswers[q.id]);
      const target = normalizeAnswer(q.answer);
      const isCorrect = uAns === target;
      if (isCorrect) score += 1;
      breakdown[q.id] = { userAns: userAnswers[q.id] || '', correctAns: q.answer, isCorrect, points: isCorrect ? 1 : 0 };
    });
  }

  // Part 2
  if (exam.parts.part2 && exam.parts.part2.questions) {
    exam.parts.part2.questions.forEach(q => {
      maxScore += 1;
      const uAns = normalizeAnswer(userAnswers[q.id]);
      const target = normalizeAnswer(q.answer);
      const isCorrect = uAns === target;
      if (isCorrect) score += 1;
      breakdown[q.id] = { userAns: userAnswers[q.id] || '', correctAns: q.answer, isCorrect, points: isCorrect ? 1 : 0 };
    });
  }

  // Part 3
  if (exam.parts.part3 && exam.parts.part3.questions) {
    exam.parts.part3.questions.forEach(q => {
      maxScore += 1;
      const uAns = normalizeAnswer(userAnswers[q.id]);
      const target = normalizeAnswer(q.answer);
      const isCorrect = uAns === target;
      if (isCorrect) score += 1;
      breakdown[q.id] = { userAns: userAnswers[q.id] || '', correctAns: q.answer, isCorrect, points: isCorrect ? 1 : 0 };
    });
  }

  // Part 4
  if (exam.parts.part4) {
    if (exam.parts.part4.questions) {
      exam.parts.part4.questions.forEach(q => {
        maxScore += 1;
        const uAns = normalizeAnswer(userAnswers[q.id]);
        const target = normalizeAnswer(q.answer);
        const isCorrect = uAns === target;
        if (isCorrect) score += 1;
        breakdown[q.id] = { userAns: userAnswers[q.id] || '', correctAns: q.answer, isCorrect, points: isCorrect ? 1 : 0 };
      });
    }
    if (exam.parts.part4.titleQuestion) {
      maxScore += 1;
      const tq = exam.parts.part4.titleQuestion;
      const uAns = normalizeAnswer(userAnswers[tq.id]);
      const target = normalizeAnswer(tq.answer);
      const isCorrect = uAns === target;
      if (isCorrect) score += 1;
      breakdown[tq.id] = { userAns: userAnswers[tq.id] || '', correctAns: tq.answer, isCorrect, points: isCorrect ? 1 : 0 };
    }
  }

  // Part 5
  if (exam.parts.part5 && exam.parts.part5.questions) {
    exam.parts.part5.questions.forEach(q => {
      maxScore += 1;
      const uAns = normalizeAnswer(userAnswers[q.id]);
      const targets = (q.acceptableAnswers || [q.answer]).map(a => normalizeAnswer(a));
      const isCorrect = targets.includes(uAns);
      if (isCorrect) score += 1;
      breakdown[q.id] = { userAns: userAnswers[q.id] || '', correctAns: q.acceptableAnswers ? q.acceptableAnswers.join(' / ') : q.answer, isCorrect, points: isCorrect ? 1 : 0 };
    });
  }

  // Part 6
  if (exam.parts.part6 && exam.parts.part6.questions) {
    exam.parts.part6.questions.forEach(q => {
      maxScore += 1;
      const uAns = normalizeAnswer(userAnswers[q.id]);
      const target = normalizeAnswer(q.answer);
      const isCorrect = uAns === target;
      if (isCorrect) score += 1;
      breakdown[q.id] = { userAns: userAnswers[q.id] || '', correctAns: q.answer, isCorrect, points: isCorrect ? 1 : 0 };
    });
  }

  // Part 7
  if (exam.parts.part7 && exam.parts.part7.questions) {
    exam.parts.part7.questions.forEach(q => {
      maxScore += 1;
      const uAns = normalizeAnswer(userAnswers[q.id]);
      const targets = (q.acceptableAnswers || [q.answer]).map(a => normalizeAnswer(a));
      const isCorrect = targets.includes(uAns);
      if (isCorrect) score += 1;
      breakdown[q.id] = { userAns: userAnswers[q.id] || '', correctAns: q.acceptableAnswers ? q.acceptableAnswers.join(' / ') : q.answer, isCorrect, points: isCorrect ? 1 : 0 };
    });
  }

  return { score, maxScore, breakdown };
}

// ────────────────────────────────────────────────────────
// POST /api/submit
// ────────────────────────────────────────────────────────
router.post('/submit', async (req, res) => {
  try {
    const { username, examId, answers } = req.body;
    if (!username || !examId) {
      return res.status(400).json({ success: false, message: 'Faltan parámetros obligatorios.' });
    }

    const cleanUser = username.trim().toLowerCase();
    const eId = parseInt(examId);

    const exam = loadExamData(eId);
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Examen no encontrado.' });
    }

    const { score, maxScore, breakdown } = gradeExam(exam, answers || {});
    const answersJson = JSON.stringify(answers || {});
    const nowIso = new Date().toISOString();

    const turso = await db.getTursoClient().catch(() => null);
    if (turso) {
      await turso.execute({
        sql: `INSERT INTO flyers_submissions (username, exam_id, auto_score, max_auto_score, raw_answers_json, status, submitted_at)
              VALUES (?, ?, ?, ?, ?, 'submitted', ?)
              ON CONFLICT(username, exam_id) DO UPDATE SET
              auto_score = excluded.auto_score,
              max_auto_score = excluded.max_auto_score,
              raw_answers_json = excluded.raw_answers_json,
              status = 'submitted',
              submitted_at = excluded.submitted_at`,
        args: [cleanUser, eId, score, maxScore, answersJson, nowIso]
      });

      await turso.execute({
        sql: `UPDATE flyers_progress SET status = 'submitted', updated_at = ? WHERE username = ? AND exam_id = ?`,
        args: [nowIso, cleanUser, eId]
      }).catch(e => {});
    } else {
      await db.withLock(async () => {
        const store = await db.fetchStore();
        const existingIdx = store.submissions.findIndex(s => s.username === cleanUser && s.examId === eId);
        const subData = {
          id: Date.now(),
          username: cleanUser,
          examId: eId,
          autoScore: score,
          maxAutoScore: maxScore,
          answers: answers || {},
          status: 'submitted',
          submittedAt: nowIso
        };

        if (existingIdx >= 0) {
          store.submissions[existingIdx] = subData;
        } else {
          store.submissions.push(subData);
        }

        const progKey = `${cleanUser}_${eId}`;
        if (store.progress[progKey]) {
          store.progress[progKey].status = 'submitted';
        }
        await db.saveStore(store);
      });
    }

    res.json({
      success: true,
      message: '¡Examen enviado y calificado con éxito!',
      result: {
        score,
        maxScore,
        percentage: Math.round((score / maxScore) * 100),
        breakdown
      }
    });
  } catch (err) {
    console.error('Error al calificar y enviar examen:', err.message);
    res.status(500).json({ success: false, message: 'Error interno al procesar tu examen.' });
  }
});

// ────────────────────────────────────────────────────────
// POST /api/admin/login
// ────────────────────────────────────────────────────────
router.post('/admin/login', (req, res) => {
  const { pin } = req.body;
  const validPin = process.env.ADMIN_PIN || 'flyers2026';
  if (pin === validPin) {
    res.json({ success: true, message: 'Acceso concedido al panel de administración.' });
  } else {
    res.status(401).json({ success: false, message: 'PIN de administración incorrecto.' });
  }
});

// ────────────────────────────────────────────────────────
// GET /api/admin/submissions
// ────────────────────────────────────────────────────────
router.get('/admin/submissions', async (req, res) => {
  try {
    const store = await db.fetchStore();
    res.json({
      success: true,
      students: store.students,
      submissions: store.submissions,
      progress: store.progress
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error cargando datos del panel admin.' });
  }
});

// ────────────────────────────────────────────────────────
// POST /api/admin/student/reassign
// ────────────────────────────────────────────────────────
router.post('/admin/student/reassign', async (req, res) => {
  try {
    const { username, examId } = req.body;
    const turso = await db.getTursoClient().catch(() => null);
    if (turso) {
      await turso.execute({
        sql: 'UPDATE flyers_students SET assigned_exam_id = ? WHERE username = ?',
        args: [parseInt(examId), username.trim().toLowerCase()]
      });
    } else {
      await db.withLock(async () => {
        const store = await db.fetchStore();
        const st = store.students.find(s => s.username === username.trim().toLowerCase());
        if (st) st.assignedExamId = parseInt(examId);
        await db.saveStore(store);
      });
    }
    res.json({ success: true, message: 'Examen reasignado exitosamente.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error reasignando examen.' });
  }
});

// ────────────────────────────────────────────────────────
// POST /api/admin/reset
// ────────────────────────────────────────────────────────
router.post('/admin/reset', async (req, res) => {
  try {
    const { username, examId, section } = req.body;
    const cleanUser = username.trim().toLowerCase();
    const eId = parseInt(examId);
    const targetExamIds = [];

    if (section === 'listening') {
      targetExamIds.push(eId + 100);
    } else if (section === 'reading') {
      targetExamIds.push(eId);
    } else {
      // Both
      targetExamIds.push(eId, eId + 100);
    }

    const turso = await db.getTursoClient().catch(() => null);
    if (turso) {
      for (const id of targetExamIds) {
        await turso.execute({
          sql: 'DELETE FROM flyers_submissions WHERE username = ? AND exam_id = ?',
          args: [cleanUser, id]
        });
        await turso.execute({
          sql: 'DELETE FROM flyers_progress WHERE username = ? AND exam_id = ?',
          args: [cleanUser, id]
        });
      }
    } else {
      await db.withLock(async () => {
        const store = await db.fetchStore();
        store.submissions = store.submissions.filter(s => !(s.username === cleanUser && targetExamIds.includes(s.examId)));
        targetExamIds.forEach(id => {
          delete store.progress[`${cleanUser}_${id}`];
          if (id > 100) delete store.progress[`listening_${cleanUser}_${eId}`];
        });
        await db.saveStore(store);
      });
    }

    res.json({ success: true, message: 'Intento reiniciado correctamente.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error reiniciando el examen.' });
  }
});

// ────────────────────────────────────────────────────────
// GET /api/progress/listening/:username/:examId
// ────────────────────────────────────────────────────────
router.get('/progress/listening/:username/:examId', async (req, res) => {
  try {
    const username = req.params.username.trim().toLowerCase();
    const examId = parseInt(req.params.examId);
    const listeningExamId = examId + 100; // offset para separar de R&W en DB

    const turso = await db.getTursoClient().catch(() => null);
    if (turso) {
      // Check submitted
      const resSub = await turso.execute({
        sql: 'SELECT * FROM flyers_submissions WHERE username = ? AND exam_id = ? LIMIT 1',
        args: [username, listeningExamId]
      });
      if (resSub.rows.length > 0) {
        const row = resSub.rows[0];
        let answers = {};
        try { answers = JSON.parse(row.raw_answers_json || '{}'); } catch (e) {}
        return res.json({
          success: true,
          status: 'submitted',
          autoScore: Number(row.auto_score),
          maxAutoScore: Number(row.max_auto_score) || 25,
          answers
        });
      }
      // Check progress
      const resProg = await turso.execute({
        sql: 'SELECT * FROM flyers_progress WHERE username = ? AND exam_id = ? LIMIT 1',
        args: [username, listeningExamId]
      });
      if (resProg.rows.length > 0) {
        const row = resProg.rows[0];
        let answers = {};
        try { answers = JSON.parse(row.raw_answers_json || '{}'); } catch (e) {}
        return res.json({ success: true, status: row.status || 'in_progress', answers });
      }
      return res.json({ success: true, status: 'new', answers: {} });
    }

    // Fallback local
    const store = await db.fetchStore();
    const progKey = `listening_${username}_${examId}`;
    const prog = store.progress[progKey] || { answers: {}, status: 'in_progress' };
    const subKey = store.submissions.find(s => s.username === username && s.examId === listeningExamId);
    if (subKey) {
      return res.json({ success: true, status: 'submitted', answers: subKey.answers || {}, autoScore: subKey.autoScore, maxAutoScore: subKey.maxAutoScore });
    }
    res.json({ success: true, status: prog.status || 'in_progress', answers: prog.answers || {} });
  } catch (err) {
    console.error('Error obteniendo progreso listening:', err.message);
    res.status(500).json({ success: false, message: 'Error al consultar progreso de listening.' });
  }
});

// ────────────────────────────────────────────────────────
// POST /api/progress/listening/save
// ────────────────────────────────────────────────────────
router.post('/progress/listening/save', async (req, res) => {
  try {
    const { username, examId, answers } = req.body;
    if (!username || !examId) {
      return res.status(400).json({ success: false, message: 'Datos incompletos.' });
    }
    const cleanUser = username.trim().toLowerCase();
    const eId = parseInt(examId);
    const listeningExamId = eId + 100;
    const answersJson = JSON.stringify(answers || {});
    const nowIso = new Date().toISOString();

    const turso = await db.getTursoClient().catch(() => null);
    if (turso) {
      await turso.execute({
        sql: `INSERT INTO flyers_progress (username, exam_id, raw_answers_json, status, updated_at)
              VALUES (?, ?, ?, 'in_progress', ?)
              ON CONFLICT(username, exam_id) DO UPDATE SET
              raw_answers_json = excluded.raw_answers_json,
              updated_at = excluded.updated_at`,
        args: [cleanUser, listeningExamId, answersJson, nowIso]
      });
    } else {
      await db.withLock(async () => {
        const store = await db.fetchStore();
        const key = `listening_${cleanUser}_${eId}`;
        store.progress[key] = { answers: answers || {}, updatedAt: nowIso, status: 'in_progress' };
        await db.saveStore(store);
      });
    }
    res.json({ success: true, message: 'Progreso de listening guardado.' });
  } catch (err) {
    console.error('Error guardando progreso listening:', err.message);
    res.status(500).json({ success: false, message: 'Error al guardar progreso de listening.' });
  }
});

// ────────────────────────────────────────────────────────
// Helper: Grade Listening exam
// ────────────────────────────────────────────────────────
function gradeListening(exam, userAnswers) {
  let score = 0;
  let maxScore = 0;
  const breakdown = {};

  if (!exam.listening) return { score, maxScore, breakdown };

  Object.keys(exam.listening).forEach(partKey => {
    const partData = exam.listening[partKey];
    if (!partData || !partData.questions) return;
    partData.questions.forEach((q, idx) => {
      const qid = `${partKey}_q${idx+1}`;
      maxScore += 1;
      const uAns = normalizeAnswer(userAnswers[qid]);
      const targets = (q.acceptableAnswers || (q.answer ? [q.answer] : [])).map(a => normalizeAnswer(a));
      const isCorrect = targets.length > 0 && targets.includes(uAns);
      if (isCorrect) score += 1;
      breakdown[qid] = { userAns: userAnswers[qid] || '', correctAns: q.acceptableAnswers ? q.acceptableAnswers.join(' / ') : (q.answer || ''), isCorrect, points: isCorrect ? 1 : 0 };
    });
  });

  return { score, maxScore, breakdown };
}

// ────────────────────────────────────────────────────────
// POST /api/submit/listening
// ────────────────────────────────────────────────────────
router.post('/submit/listening', async (req, res) => {
  try {
    const { username, examId, answers } = req.body;
    if (!username || !examId) {
      return res.status(400).json({ success: false, message: 'Faltan parámetros.' });
    }
    const cleanUser = username.trim().toLowerCase();
    const eId = parseInt(examId);
    const listeningExamId = eId + 100;

    const exam = loadExamData(eId);
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Examen no encontrado.' });
    }

    const { score, maxScore, breakdown } = gradeListening(exam, answers || {});
    const answersJson = JSON.stringify(answers || {});
    const nowIso = new Date().toISOString();

    const turso = await db.getTursoClient().catch(() => null);
    if (turso) {
      await turso.execute({
        sql: `INSERT INTO flyers_submissions (username, exam_id, auto_score, max_auto_score, raw_answers_json, status, submitted_at)
              VALUES (?, ?, ?, ?, ?, 'submitted', ?)
              ON CONFLICT(username, exam_id) DO UPDATE SET
              auto_score = excluded.auto_score,
              max_auto_score = excluded.max_auto_score,
              raw_answers_json = excluded.raw_answers_json,
              status = 'submitted',
              submitted_at = excluded.submitted_at`,
        args: [cleanUser, listeningExamId, score, maxScore, answersJson, nowIso]
      });
      await turso.execute({
        sql: `UPDATE flyers_progress SET status = 'submitted', updated_at = ? WHERE username = ? AND exam_id = ?`,
        args: [nowIso, cleanUser, listeningExamId]
      }).catch(() => {});
    } else {
      await db.withLock(async () => {
        const store = await db.fetchStore();
        const existingIdx = store.submissions.findIndex(s => s.username === cleanUser && s.examId === listeningExamId);
        const subData = { id: Date.now(), username: cleanUser, examId: listeningExamId, autoScore: score, maxAutoScore: maxScore, answers: answers || {}, status: 'submitted', submittedAt: nowIso };
        if (existingIdx >= 0) { store.submissions[existingIdx] = subData; } else { store.submissions.push(subData); }
        const progKey = `listening_${cleanUser}_${eId}`;
        if (store.progress[progKey]) store.progress[progKey].status = 'submitted';
        await db.saveStore(store);
      });
    }

    res.json({
      success: true,
      message: '¡Listening enviado y calificado!',
      result: { score, maxScore, percentage: Math.round((score / (maxScore || 1)) * 100), breakdown }
    });
  } catch (err) {
    console.error('Error al calificar listening:', err.message);
    res.status(500).json({ success: false, message: 'Error interno al procesar el listening.' });
  }
});

// ────────────────────────────────────────────────────────
// GET /api/admin/pedagogical-analysis
// ────────────────────────────────────────────────────────
const pedagogicalService = require('../services/pedagogicalAnalysis');

router.get('/admin/pedagogical-analysis', async (req, res) => {
  try {
    const analysis = await pedagogicalService.getFullPedagogicalAnalysis();
    res.json({
      success: true,
      analysis
    });
  } catch (err) {
    console.error('Error generando análisis pedagógico:', err.message);
    res.status(500).json({ success: false, message: 'Error al procesar el análisis pedagógico.' });
  }
});

// ────────────────────────────────────────────────────────
// GET /api/admin/planning-markdown
// ────────────────────────────────────────────────────────
router.get('/admin/planning-markdown', async (req, res) => {
  try {
    const analysis = await pedagogicalService.getFullPedagogicalAnalysis();
    const markdown = pedagogicalService.generatePlanningMarkdown(analysis);
    res.json({
      success: true,
      markdown
    });
  } catch (err) {
    console.error('Error generando markdown de planeación:', err.message);
    res.status(500).json({ success: false, message: 'Error al generar la planeación en Markdown.' });
  }
});

// ────────────────────────────────────────────────────────
// GET /api/admin/download-planning-md
// ────────────────────────────────────────────────────────
router.get('/admin/download-planning-md', async (req, res) => {
  try {
    const analysis = await pedagogicalService.getFullPedagogicalAnalysis();
    const markdown = pedagogicalService.generatePlanningMarkdown(analysis);
    const filename = 'PLANEACION_3ER_TRIMESTRE_CAMBRIDGE_FLYERS_A2.md';

    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(markdown);
  } catch (err) {
    console.error('Error descargando planeación markdown:', err.message);
    res.status(500).send('Error interno generando el archivo de planeación.');
  }
});

module.exports = router;
