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
  const searchStudent = document.getElementById('searchStudent');
  const studentsTableBody = document.getElementById('studentsTableBody');

  const detailModal = document.getElementById('detailModal');
  const detailCloseBtn = document.getElementById('detailCloseBtn');

  // Check existing session
  if (sessionStorage.getItem('flyers_admin_authed') === 'true') {
    showDashboard();
  }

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

  function showDashboard() {
    adminLoginSection.style.display = 'none';
    adminDashboardSection.style.display = 'block';
    loadAdminData();
  }

  document.getElementById('logoutAdminBtn').addEventListener('click', () => {
    sessionStorage.removeItem('flyers_admin_authed');
    window.location.href = '/admin';
  });

  document.getElementById('refreshBtn').addEventListener('click', loadAdminData);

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
    document.getElementById('statTotalStudents').textContent = allStudents.length;
    document.getElementById('statSubmissions').textContent = allSubmissions.length;

    if (allSubmissions.length > 0) {
      const totalPoints = allSubmissions.reduce((acc, curr) => acc + (curr.autoScore || 0), 0);
      const totalMax = allSubmissions.reduce((acc, curr) => acc + (curr.maxAutoScore || 71), 0);
      const avg = (totalPoints / allSubmissions.length).toFixed(1);
      const avgMax = (totalMax / allSubmissions.length).toFixed(0);
      document.getElementById('statAverage').textContent = `${avg} / ${avgMax}`;
    } else {
      document.getElementById('statAverage').textContent = '0 / 71';
    }
  }

  function renderTable() {
    const gradeVal = filterGrade.value;
    const examVal = filterExam.value;
    const searchVal = searchStudent.value.toLowerCase().trim();

    let filtered = allStudents.filter(s => {
      if (gradeVal !== 'ALL' && s.grade !== gradeVal) return false;
      if (examVal !== 'ALL' && String(s.assignedExamId) !== examVal) return false;
      if (searchVal) {
        const full = `${s.firstName} ${s.lastName} ${s.username}`.toLowerCase();
        if (!full.includes(searchVal)) return false;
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
      const sub = allSubmissions.find(sub => sub.username === s.username && sub.examId === s.assignedExamId);
      const progKey = `${s.username}_${s.assignedExamId}`;
      const prog = allProgress[progKey];

      let statusBadge = `<span style="color: var(--text-muted); font-weight: 600;">Sin iniciar</span>`;
      let scoreBadge = `<span>- / 71</span>`;
      let actionsHtml = `
        <select class="form-select reassign-select" data-user="${s.username}" style="padding: 0.25rem 0.5rem; font-size: 0.85rem; width: auto; display: inline-block;">
          <option value="1" ${s.assignedExamId === 1 ? 'selected' : ''}>Examen 1</option>
          <option value="2" ${s.assignedExamId === 2 ? 'selected' : ''}>Examen 2</option>
          <option value="3" ${s.assignedExamId === 3 ? 'selected' : ''}>Examen 3</option>
        </select>
      `;

      if (sub) {
        const maxScore = sub.maxAutoScore || 71;
        const pct = Math.round((sub.autoScore / maxScore) * 100);
        statusBadge = `<span style="background: var(--success-light); color: var(--success); padding: 4px 10px; border-radius: 12px; font-weight: 700; font-size: 0.85rem;">Entregado</span>`;
        const scoreClass = pct >= 80 ? 'score-high' : pct >= 50 ? 'score-mid' : 'score-low';
        scoreBadge = `<span class="score-badge ${scoreClass}">${sub.autoScore} / ${maxScore} (${pct}%)</span>`;
        
        actionsHtml += `
          <button class="btn-secondary view-detail-btn" data-user="${s.username}" data-exam="${s.assignedExamId}" style="padding: 0.25rem 0.65rem; font-size: 0.85rem; margin-left: 0.5rem;">🔍 Ver Respuestas</button>
          <button class="btn-secondary reset-btn" data-user="${s.username}" data-exam="${s.assignedExamId}" style="padding: 0.25rem 0.65rem; font-size: 0.85rem; color: var(--danger); border-color: var(--danger-light); margin-left: 0.25rem;">🔄 Reiniciar</button>
        `;
      } else if (prog && prog.status === 'in_progress') {
        statusBadge = `<span style="background: var(--warning-light); color: var(--warning); padding: 4px 10px; border-radius: 12px; font-weight: 700; font-size: 0.85rem;">En Progreso</span>`;
        actionsHtml += `
          <button class="btn-secondary reset-btn" data-user="${s.username}" data-exam="${s.assignedExamId}" style="padding: 0.25rem 0.65rem; font-size: 0.85rem; color: var(--danger); border-color: var(--danger-light); margin-left: 0.5rem;">🔄 Reiniciar</button>
        `;
      }

      return `
        <tr>
          <td><strong>${s.lastName}, ${s.firstName}</strong><br><small style="color: var(--text-muted);">${s.username}</small></td>
          <td><span style="background: #f1f5f9; padding: 4px 10px; border-radius: 8px; font-weight: 700; font-size: 0.85rem;">${s.grade}</span></td>
          <td><strong>Examen ${s.assignedExamId}</strong></td>
          <td>${statusBadge}</td>
          <td>${scoreBadge}</td>
          <td>${actionsHtml}</td>
        </tr>
      `;
    }).join('');

    bindAdminTableEvents();
  }

  function bindAdminTableEvents() {
    // Reasignar examen
    document.querySelectorAll('.reassign-select').forEach(sel => {
      sel.addEventListener('change', async (e) => {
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

    // Ver respuestas
    document.querySelectorAll('.view-detail-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const username = btn.getAttribute('data-user');
        const examId = parseInt(btn.getAttribute('data-exam'));
        showDetailModal(username, examId);
      });
    });

    // Reiniciar intento
    document.querySelectorAll('.reset-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const username = btn.getAttribute('data-user');
        const examId = parseInt(btn.getAttribute('data-exam'));
        if (confirm(`¿Estás seguro de que deseas reiniciar el examen de ${username}? Se borrará el intento y las respuestas para que el alumno empiece de nuevo.`)) {
          try {
            const res = await fetch('/api/admin/reset', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ username, examId })
            });
            const data = await res.json();
            if (data.success) {
              alert('✅ Examen reiniciado exitosamente.');
              loadAdminData();
            } else {
              alert(data.message || 'No se pudo reiniciar el examen.');
            }
          } catch (err) {
            console.error('Error reiniciando examen:', err);
            alert('Error de red al intentar reiniciar el examen.');
          }
        }
      });
    });
  }

  async function showDetailModal(username, examId) {
    const student = allStudents.find(s => s.username === username);
    const sub = allSubmissions.find(s => s.username === username && s.examId === examId);

    if (!student || !sub) return;

    const maxScore = sub.maxAutoScore || 71;
    const pct = Math.round((sub.autoScore / maxScore) * 100);

    document.getElementById('detailStudentName').textContent = `${student.firstName} ${student.lastName} (${student.grade})`;
    document.getElementById('detailExamInfo').textContent = `Examen Flyers ${examId} • Puntaje: ${sub.autoScore} / ${maxScore} (${pct}%)`;

    // Cargar estructura del examen
    try {
      const res = await fetch(`/api/exams/${examId}`);
      const data = await res.json();

      if (data.success && data.exam) {
        renderDetailBreakdown(data.exam, sub.answers);
        detailModal.classList.add('active');
      }
    } catch (err) {
      console.error('Error cargando examen para detalle:', err);
    }
  }

  function renderDetailBreakdown(exam, userAnswers) {
    const detailContent = document.getElementById('detailContent');
    let html = '';

    // Iterar por todas las partes (1 a 7)
    for (let pNum = 1; pNum <= 7; pNum++) {
      const partKey = `part${pNum}`;
      const partData = exam.parts[partKey];
      if (!partData) continue;

      html += `<h4 style="color: var(--primary-hover); margin-top: 1.5rem; margin-bottom: 0.75rem; border-bottom: 2px solid var(--primary-light); padding-bottom: 0.25rem;">Parte ${pNum}</h4>`;

      if (partData.questions) {
        partData.questions.forEach(q => {
          const uAns = (userAnswers[q.id] || '').trim();
          let cAns = q.answer;
          if (q.acceptableAnswers) cAns = q.acceptableAnswers.join(' / ');

          const isOk = checkAnswerMatch(uAns, q);
          const icon = isOk ? '✅' : '❌';
          const bg = isOk ? 'background: #f0fdf4;' : 'background: #fef2f2;';

          html += `
            <div style="${bg} padding: 0.75rem 1rem; border-radius: 8px; margin-bottom: 0.5rem; display: flex; justify-content: space-between; align-items: center; font-size: 0.9rem;">
              <div>
                <strong>${q.num}.</strong> ${q.text || `Espacio (${q.num})`}<br>
                <span style="color: var(--text-muted);">Resp. Alumno:</span> <strong style="color: ${isOk ? 'var(--success)' : 'var(--danger)'};">${uAns || '(en blanco)'}</strong>
              </div>
              <div style="text-align: right;">
                ${icon} <span style="font-size: 0.8rem; color: var(--text-muted);">Correcta: ${cAns}</span>
              </div>
            </div>
          `;
        });
      }

      if (partData.titleQuestion) {
        const tq = partData.titleQuestion;
        const uAns = (userAnswers[tq.id] || '').trim();
        const isOk = uAns.toLowerCase() === tq.answer.toLowerCase();
        const icon = isOk ? '✅' : '❌';
        const bg = isOk ? 'background: #f0fdf4;' : 'background: #fef2f2;';

        html += `
          <div style="${bg} padding: 0.75rem 1rem; border-radius: 8px; margin-bottom: 0.5rem; display: flex; justify-content: space-between; align-items: center; font-size: 0.9rem;">
            <div>
              <strong>Título:</strong> ${tq.text}<br>
              <span style="color: var(--text-muted);">Resp. Alumno:</span> <strong style="color: ${isOk ? 'var(--success)' : 'var(--danger)'};">${uAns || '(en blanco)'}</strong>
            </div>
            <div style="text-align: right;">
              ${icon} <span style="font-size: 0.8rem; color: var(--text-muted);">Correcta: ${tq.answer}</span>
            </div>
          </div>
        `;
      }
    }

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

  detailCloseBtn.addEventListener('click', () => {
    detailModal.classList.remove('active');
  });

  window.addEventListener('click', (e) => {
    if (e.target === detailModal) {
      detailModal.classList.remove('active');
    }
  });
});
