document.addEventListener('DOMContentLoaded', () => {
  let allStudents = [];
  let allSubmissions = [];
  let allProgress = {};

  const adminLoginSection = document.getElementById('adminLoginSection');
  const adminDashboardSection = document.getElementById('adminDashboardSection');
  const adminLoginForm = document.getElementById('adminLoginForm');
  const adminPin = document.getElementById('adminPin');
  const adminLoginAlert = document.getElementById('adminLoginAlert');

  const filterGrade = document.getElementById('filterGrade');
  const filterExam = document.getElementById('filterExam');
  const filterStatus = document.getElementById('filterStatus');
  const searchStudent = document.getElementById('searchStudent');
  const studentsTableBody = document.getElementById('studentsTableBody');

  const detailModal = document.getElementById('detailModal');
  const detailCloseBtn = document.getElementById('detailCloseBtn');

  // Check existing session
  if (sessionStorage.getItem('flyers_admin_authed') === 'true') {
    showDashboard();
  }

  if (adminLoginForm) {
    adminLoginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pin = adminPin.value.trim();

      try {
        const res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin })
        });
        const data = await res.json();

        if (data.success) {
          sessionStorage.setItem('flyers_admin_authed', 'true');
          showDashboard();
        } else {
          adminLoginAlert.style.display = 'block';
          adminLoginAlert.textContent = data.message || 'PIN Incorrecto.';
        }
      } catch (err) {
        console.error('Error admin login:', err);
        adminLoginAlert.style.display = 'block';
        adminLoginAlert.textContent = 'Error de conexión.';
      }
    });
  }

  function showDashboard() {
    if (adminLoginSection) adminLoginSection.style.display = 'none';
    if (adminDashboardSection) adminDashboardSection.style.display = 'block';
    loadAdminData();
  }

  const logoutBtn = document.getElementById('logoutAdminBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      sessionStorage.removeItem('flyers_admin_authed');
      window.location.href = '/admin';
    });
  }

  const refreshBtn = document.getElementById('refreshBtn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', loadAdminData);
  }

  if (filterGrade) filterGrade.addEventListener('change', renderTable);
  if (filterExam) filterExam.addEventListener('change', renderTable);
  if (filterStatus) filterStatus.addEventListener('change', renderTable);
  if (searchStudent) searchStudent.addEventListener('input', renderTable);

  async function loadAdminData() {
    try {
      const res = await fetch('/api/admin/submissions');
      const data = await res.json();

      if (data.success) {
        allStudents = data.students || [];
        allSubmissions = data.submissions || [];
        allProgress = data.progress || {};

        calculateStats();
        renderTable();
      }
    } catch (err) {
      console.error('Error cargando datos admin:', err);
    }
  }

  function calculateStats() {
    const totalSt = allStudents.length;
    const readingSubs = allSubmissions.filter(s => s.examId <= 3);
    const listeningSubs = allSubmissions.filter(s => s.examId > 100);

    const statSt = document.getElementById('statTotalStudents');
    const statRWSub = document.getElementById('statReadingSubmissions');
    const statLSSub = document.getElementById('statListeningSubmissions');
    const statRWAvg = document.getElementById('statReadingAvg');
    const statLSAvg = document.getElementById('statListeningAvg');

    if (statSt) statSt.textContent = totalSt;
    if (statRWSub) statRWSub.textContent = readingSubs.length;
    if (statLSSub) statLSSub.textContent = listeningSubs.length;

    if (statRWAvg) {
      if (readingSubs.length > 0) {
        const totalPts = readingSubs.reduce((acc, c) => acc + (c.autoScore || 0), 0);
        const avg = (totalPts / readingSubs.length).toFixed(1);
        statRWAvg.textContent = `${avg} / 71`;
      } else {
        statRWAvg.textContent = '0 / 71';
      }
    }

    if (statLSAvg) {
      if (listeningSubs.length > 0) {
        const totalPts = listeningSubs.reduce((acc, c) => acc + (c.autoScore || 0), 0);
        const avg = (totalPts / listeningSubs.length).toFixed(1);
        statLSAvg.textContent = `${avg} / 25`;
      } else {
        statLSAvg.textContent = '0 / 25';
      }
    }
  }

  function renderTable() {
    const gradeVal = filterGrade ? filterGrade.value : 'ALL';
    const examVal = filterExam ? filterExam.value : 'ALL';
    const statusVal = filterStatus ? filterStatus.value : 'ALL';
    const searchVal = searchStudent ? searchStudent.value.toLowerCase().trim() : '';

    let filtered = allStudents.filter(s => {
      if (gradeVal !== 'ALL' && s.grade !== gradeVal) return false;
      if (examVal !== 'ALL' && String(s.assignedExamId) !== examVal) return false;
      if (searchVal) {
        const full = `${s.firstName} ${s.lastName} ${s.username}`.toLowerCase();
        if (!full.includes(searchVal)) return false;
      }

      const subRW = allSubmissions.find(sub => sub.username === s.username && sub.examId === s.assignedExamId);
      const subLS = allSubmissions.find(sub => sub.username === s.username && sub.examId === (s.assignedExamId + 100));

      if (statusVal === 'submitted_any') {
        if (!subRW && !subLS) return false;
      } else if (statusVal === 'submitted_both') {
        if (!subRW || !subLS) return false;
      } else if (statusVal === 'pending') {
        if (subRW && subLS) return false;
      }

      return true;
    });

    if (filtered.length === 0) {
      studentsTableBody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 2rem; color: var(--text-muted);">
            No se encontraron estudiantes con los filtros seleccionados.
          </td>
        </tr>
      `;
      return;
    }

    studentsTableBody.innerHTML = filtered.map(s => {
      const eId = s.assignedExamId;
      const subRW = allSubmissions.find(sub => sub.username === s.username && sub.examId === eId);
      const subLS = allSubmissions.find(sub => sub.username === s.username && sub.examId === (eId + 100));

      const progRW = allProgress[`${s.username}_${eId}`];
      const progLS = allProgress[`${s.username}_${eId + 100}`] || allProgress[`listening_${s.username}_${eId}`];

      // ── Reading column ──
      let rwContent = '';
      if (subRW) {
        const maxScore = subRW.maxAutoScore || 71;
        const pct = Math.round((subRW.autoScore / maxScore) * 100);
        const scoreClass = pct >= 80 ? 'score-high' : pct >= 50 ? 'score-mid' : 'score-low';
        rwContent = `
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;">
            <span class="score-badge ${scoreClass}">${subRW.autoScore} / ${maxScore} (${pct}%)</span>
            <button type="button" class="btn-secondary view-detail-btn" data-type="reading" data-user="${s.username}" data-exam="${eId}" style="padding: 0.2rem 0.55rem; font-size: 0.8rem;">🔍 Ver</button>
          </div>`;
      } else if (progRW && progRW.answers && Object.keys(progRW.answers).length > 0) {
        const rwAnsCount = Object.keys(progRW.answers).filter(k => (progRW.answers[k] || '').trim() !== '').length;
        if (rwAnsCount > 0) {
          rwContent = `
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;">
              <span style="background: var(--warning-light); color: var(--warning); padding: 4px 8px; border-radius: 8px; font-weight: 700; font-size: 0.8rem;">🟡 En Progreso (${rwAnsCount} resp.)</span>
              <button type="button" class="btn-secondary view-detail-btn" data-type="reading" data-user="${s.username}" data-exam="${eId}" style="padding: 0.2rem 0.55rem; font-size: 0.8rem; border-color: var(--warning); color: var(--warning);">🔍 Ver Avance</button>
            </div>`;
        } else {
          rwContent = `<span style="color: var(--text-muted); font-size: 0.85rem;">⏳ Sin iniciar</span>`;
        }
      } else {
        rwContent = `<span style="color: var(--text-muted); font-size: 0.85rem;">⏳ Sin iniciar</span>`;
      }

      // ── Listening column ──
      let lsContent = '';
      if (subLS) {
        const maxScore = subLS.maxAutoScore || 25;
        const pct = Math.round((subLS.autoScore / maxScore) * 100);
        const scoreClass = pct >= 80 ? 'score-high' : pct >= 50 ? 'score-mid' : 'score-low';
        lsContent = `
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;">
            <span class="score-badge ${scoreClass}" style="background:#ede9fe;color:#5b21b6">${subLS.autoScore} / ${maxScore} (${pct}%)</span>
            <button type="button" class="btn-secondary view-detail-btn" data-type="listening" data-user="${s.username}" data-exam="${eId}" style="padding: 0.2rem 0.55rem; font-size: 0.8rem; border-color:#c4b5fd; color:#5b21b6;">🔍 Ver</button>
          </div>`;
      } else if (progLS && progLS.answers && Object.keys(progLS.answers).length > 0) {
        const lsAnsCount = Object.keys(progLS.answers).filter(k => (progLS.answers[k] || '').trim() !== '').length;
        if (lsAnsCount > 0) {
          lsContent = `
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;">
              <span style="background: #ede9fe; color: #7c3aed; padding: 4px 8px; border-radius: 8px; font-weight: 700; font-size: 0.8rem;">🟣 En Progreso (${lsAnsCount} resp.)</span>
              <button type="button" class="btn-secondary view-detail-btn" data-type="listening" data-user="${s.username}" data-exam="${eId}" style="padding: 0.2rem 0.55rem; font-size: 0.8rem; border-color:#c4b5fd; color:#5b21b6;">🔍 Ver Avance</button>
            </div>`;
        } else {
          lsContent = `<span style="color: var(--text-muted); font-size: 0.85rem;">⏳ Sin iniciar</span>`;
        }
      } else {
        lsContent = `<span style="color: var(--text-muted); font-size: 0.85rem;">⏳ Sin iniciar</span>`;
      }

      // ── Actions column ──
      let actionsHtml = `
        <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
          <select class="form-select reassign-select" data-user="${s.username}" style="padding: 0.25rem 0.4rem; font-size: 0.82rem; width: auto;" title="Reasignar Examen">
            <option value="1" ${eId === 1 ? 'selected' : ''}>Ex. 1</option>
            <option value="2" ${eId === 2 ? 'selected' : ''}>Ex. 2</option>
            <option value="3" ${eId === 3 ? 'selected' : ''}>Ex. 3</option>
          </select>
          <button type="button" class="btn-secondary reset-btn" data-user="${s.username}" data-exam="${eId}" style="padding: 0.25rem 0.5rem; font-size: 0.8rem; color: var(--danger); border-color: var(--danger-light);" title="Reiniciar intento">🔄 Reiniciar</button>
        </div>
      `;

      return `
        <tr>
          <td><strong>${s.lastName}, ${s.firstName}</strong><br><small style="color: var(--text-muted);">${s.username}</small></td>
          <td><span style="background: #f1f5f9; padding: 3px 8px; border-radius: 6px; font-weight: 700; font-size: 0.82rem;">${s.grade}</span></td>
          <td><strong>Examen ${eId}</strong></td>
          <td>${rwContent}</td>
          <td>${lsContent}</td>
          <td>${actionsHtml}</td>
        </tr>
      `;
    }).join('');

    bindAdminTableEvents();
  }

  function bindAdminTableEvents() {
    // Reasignar examen
    document.querySelectorAll('.reassign-select').forEach(sel => {
      sel.addEventListener('change', async () => {
        const username = sel.getAttribute('data-user');
        const examId = sel.value;
        try {
          const res = await fetch('/api/admin/student/reassign', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, examId })
          });
          const data = await res.json();
          if (data.success) {
            loadAdminData();
          }
        } catch (err) {
          console.error('Error reasignando examen:', err);
        }
      });
    });

    // Ver respuestas (Reading o Listening, ya sea entregado o en progreso)
    document.querySelectorAll('.view-detail-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const username = btn.getAttribute('data-user');
        const examId = parseInt(btn.getAttribute('data-exam'));
        const type = btn.getAttribute('data-type'); // 'reading' o 'listening'
        showDetailModal(username, examId, type);
      });
    });

    // Reiniciar intento
    document.querySelectorAll('.reset-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const username = btn.getAttribute('data-user');
        const examId = parseInt(btn.getAttribute('data-exam'));

        const choice = prompt(`¿Qué sección deseas reiniciar para ${username}?\n\nEscribe:\n1 = Solo Reading & Writing\n2 = Solo Listening\n3 = Ambos (Examen Completo)\n\n(Cancelar para no hacer cambios)`);
        if (!choice) return;

        let section = 'all';
        if (choice === '1') section = 'reading';
        else if (choice === '2') section = 'listening';
        else if (choice === '3') section = 'all';
        else {
          alert('Opción no válida.');
          return;
        }

        try {
          const res = await fetch('/api/admin/reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, examId, section })
          });
          const data = await res.json();
          if (data.success) {
            alert('✅ Intento reiniciado correctamente.');
            loadAdminData();
          } else {
            alert(data.message || 'No se pudo reiniciar.');
          }
        } catch (err) {
          console.error('Error reiniciando examen:', err);
          alert('Error de red al intentar reiniciar.');
        }
      });
    });
  }

  async function showDetailModal(username, examId, sectionType = 'reading') {
    const student = allStudents.find(s => s.username === username);
    const targetExamId = sectionType === 'listening' ? (examId + 100) : examId;
    const sub = allSubmissions.find(s => s.username === username && s.examId === targetExamId);

    const prog = (sectionType === 'listening')
      ? (allProgress[`${username}_${targetExamId}`] || allProgress[`listening_${username}_${examId}`])
      : allProgress[`${username}_${examId}`];

    const userAnswers = (sub && sub.answers) || (prog && prog.answers) || {};

    if (!student || (!sub && Object.keys(userAnswers).length === 0)) {
      alert('El alumno no tiene respuestas guardadas en esta sección aún.');
      return;
    }

    const defaultMax = sectionType === 'listening' ? 25 : 71;
    const maxScore = sub ? (sub.maxAutoScore || defaultMax) : defaultMax;
    const sectionLabel = sectionType === 'listening' ? '🎧 Listening' : '📖 Reading & Writing';

    document.getElementById('detailStudentName').textContent = `${student.firstName} ${student.lastName} (${student.grade})`;

    if (sub) {
      const pct = Math.round((sub.autoScore / maxScore) * 100);
      document.getElementById('detailExamInfo').textContent = `${sectionLabel} • Examen ${examId} • ✅ Entregado: ${sub.autoScore} / ${maxScore} (${pct}%) • Fecha: ${new Date(sub.submittedAt).toLocaleString()}`;
    } else {
      const answeredCount = Object.keys(userAnswers).filter(k => (userAnswers[k] || '').trim() !== '').length;
      document.getElementById('detailExamInfo').textContent = `${sectionLabel} • Examen ${examId} • 🟡 En Progreso / Borrador (${answeredCount} respuestas guardadas hasta ahora) • Actualizado: ${prog && prog.updatedAt ? new Date(prog.updatedAt).toLocaleString() : 'Reciente'}`;
    }

    // Cargar estructura del examen base
    try {
      const res = await fetch(`/api/exams/${examId}`);
      const data = await res.json();

      if (data.success && data.exam) {
        if (sectionType === 'listening') {
          renderListeningDetailBreakdown(data.exam, userAnswers);
        } else {
          renderReadingDetailBreakdown(data.exam, userAnswers);
        }
        detailModal.classList.add('active');
      }
    } catch (err) {
      console.error('Error cargando examen para detalle:', err);
    }
  }

  function renderReadingDetailBreakdown(exam, userAnswers) {
    const detailContent = document.getElementById('detailContent');
    let html = '';
    const parts = exam.parts || {};

    for (let pNum = 1; pNum <= 7; pNum++) {
      const partKey = `part${pNum}`;
      const partData = parts[partKey];
      if (!partData) continue;

      html += `<h4 style="color: var(--primary-hover); margin-top: 1.5rem; margin-bottom: 0.75rem; border-bottom: 2px solid var(--primary-light); padding-bottom: 0.25rem;">📖 Reading & Writing - Parte ${pNum} (${(partData.questions || []).length} Qs)</h4>`;

      if (partData.questions) {
        partData.questions.forEach(q => {
          const uAns = (userAnswers[q.id] || '').trim();
          let cAns = q.answer || (q.acceptableAnswers ? q.acceptableAnswers.join(' / ') : '');

          const isOk = checkAnswerMatch(uAns, q);
          const icon = !uAns ? '⚪' : (isOk ? '✅' : '❌');
          const bg = !uAns ? 'background: #f8fafc;' : (isOk ? 'background: #f0fdf4;' : 'background: #fef2f2;');

          html += `
            <div style="${bg} padding: 0.75rem 1rem; border-radius: 8px; margin-bottom: 0.5rem; display: flex; justify-content: space-between; align-items: center; font-size: 0.9rem;">
              <div style="flex: 1;">
                <strong>${q.num}.</strong> ${q.text || `Espacio (${q.num})`}<br>
                <span style="color: var(--text-muted);">Resp. Alumno:</span> <strong style="color: ${!uAns ? 'var(--text-muted)' : (isOk ? 'var(--success)' : 'var(--danger)')};">${uAns || '(en blanco / aún no respondida)'}</strong>
              </div>
              <div style="text-align: right; margin-left: 1rem;">
                ${icon} <span style="font-size: 0.82rem; color: var(--text-muted);">Correcta: <strong style="color:var(--primary-hover)">${cAns}</strong></span>
              </div>
            </div>
          `;
        });
      }

      if (partData.titleQuestion) {
        const tq = partData.titleQuestion;
        const uAns = (userAnswers[tq.id] || '').trim();
        const isOk = uAns.toLowerCase() === (tq.answer || '').toLowerCase();
        const icon = !uAns ? '⚪' : (isOk ? '✅' : '❌');
        const bg = !uAns ? 'background: #f8fafc;' : (isOk ? 'background: #f0fdf4;' : 'background: #fef2f2;');

        html += `
          <div style="${bg} padding: 0.75rem 1rem; border-radius: 8px; margin-bottom: 0.5rem; display: flex; justify-content: space-between; align-items: center; font-size: 0.9rem;">
            <div style="flex: 1;">
              <strong>Título:</strong> ${tq.text}<br>
              <span style="color: var(--text-muted);">Resp. Alumno:</span> <strong style="color: ${!uAns ? 'var(--text-muted)' : (isOk ? 'var(--success)' : 'var(--danger)')};">${uAns || '(en blanco)'}</strong>
            </div>
            <div style="text-align: right; margin-left: 1rem;">
              ${icon} <span style="font-size: 0.82rem; color: var(--text-muted);">Correcta: <strong style="color:var(--primary-hover)">${tq.answer}</strong></span>
            </div>
          </div>
        `;
      }
    }

    detailContent.innerHTML = html;
  }

  function renderListeningDetailBreakdown(exam, userAnswers) {
    const detailContent = document.getElementById('detailContent');
    let html = '';
    const listening = exam.listening || {};

    Object.keys(listening).forEach((partKey, pIdx) => {
      const partData = listening[partKey];
      if (!partData) return;
      const partNum = pIdx + 1;

      html += `<h4 style="color: #7c3aed; margin-top: 1.5rem; margin-bottom: 0.75rem; border-bottom: 2px solid #ede9fe; padding-bottom: 0.25rem;">🎧 Listening - Parte ${partNum}: ${partData.title || ''} (${(partData.questions || []).length} Qs)</h4>`;

      if (partData.questions) {
        partData.questions.forEach((q, idx) => {
          const qid = `${partKey}_q${idx + 1}`;
          const uAns = (userAnswers[qid] || '').trim();
          const targets = (q.acceptableAnswers || (q.answer ? [q.answer] : [])).map(a => String(a).trim());
          const cAns = targets.join(' / ');

          const isOk = targets.length > 0 && targets.some(t => t.toLowerCase() === uAns.toLowerCase());
          const icon = !uAns ? '⚪' : (isOk ? '✅' : '❌');
          const bg = !uAns ? 'background: #f8fafc;' : (isOk ? 'background: #f0fdf4;' : 'background: #fef2f2;');

          html += `
            <div style="${bg} padding: 0.75rem 1rem; border-radius: 8px; margin-bottom: 0.5rem; display: flex; justify-content: space-between; align-items: center; font-size: 0.9rem;">
              <div style="flex: 1;">
                <strong>${idx + 1}.</strong> ${q.text || q.activity || `Pregunta ${idx + 1}`}<br>
                <span style="color: var(--text-muted);">Resp. Alumno:</span> <strong style="color: ${!uAns ? 'var(--text-muted)' : (isOk ? 'var(--success)' : 'var(--danger)')};">${uAns || '(en blanco / aún no respondida)'}</strong>
              </div>
              <div style="text-align: right; margin-left: 1rem;">
                ${icon} <span style="font-size: 0.82rem; color: var(--text-muted);">Correcta: <strong style="color:#5b21b6">${cAns}</strong></span>
              </div>
            </div>
          `;
        });
      }
    });

    detailContent.innerHTML = html;
  }

  function checkAnswerMatch(userAns, q) {
    if (!userAns) return false;
    const clean = userAns.trim().toLowerCase();
    if (q.answer && clean === q.answer.toLowerCase()) return true;
    if (q.acceptableAnswers) {
      return q.acceptableAnswers.some(a => a.toLowerCase() === clean);
    }
    return false;
  }

  if (detailCloseBtn && detailModal) {
    detailCloseBtn.addEventListener('click', () => {
      detailModal.classList.remove('active');
    });
  }

  window.addEventListener('click', (e) => {
    if (e.target === detailModal) {
      detailModal.classList.remove('active');
    }
  });
});
