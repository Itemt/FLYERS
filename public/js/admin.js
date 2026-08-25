document.addEventListener('DOMContentLoaded', () => {
  let allStudents = [];
  let allSubmissions = [];
  let allProgress = {};
  let pedagogicalAnalysisData = null;
  let planningMarkdownText = '';

  const adminLoginSection = document.getElementById('adminLoginSection');
  const adminDashboardSection = document.getElementById('adminDashboardSection');
  const adminLoginForm = document.getElementById('adminLoginForm');
  const adminPin = document.getElementById('adminPin');
  const adminLoginAlert = document.getElementById('adminLoginAlert');

  // Filters & Table Elements
  const filterGrade = document.getElementById('filterGrade');
  const filterExam = document.getElementById('filterExam');
  const filterStatus = document.getElementById('filterStatus');
  const searchStudent = document.getElementById('searchStudent');
  const studentsTableBody = document.getElementById('studentsTableBody');

  // Modal Elements
  const detailModal = document.getElementById('detailModal');
  const detailCloseBtn = document.getElementById('detailCloseBtn');

  // Tab Navigation
  const tabButtons = document.querySelectorAll('.admin-tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');

  // Check existing session
  if (sessionStorage.getItem('flyers_admin_authed') === 'true') {
    showDashboard();
  }

  // Admin Login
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
    loadAllAdminData();
  }

  // Logout
  const logoutBtn = document.getElementById('logoutAdminBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      sessionStorage.removeItem('flyers_admin_authed');
      window.location.href = '/admin';
    });
  }

  // Refresh
  const refreshBtn = document.getElementById('refreshBtn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      showToast('🔄 Actualizando todos los datos...');
      loadAllAdminData();
    });
  }

  // Quick Download Buttons
  const headerQuickDownloadBtn = document.getElementById('headerQuickDownloadBtn');
  if (headerQuickDownloadBtn) {
    headerQuickDownloadBtn.addEventListener('click', triggerMarkdownDownload);
  }

  const downloadMdFromCurriculumBtn = document.getElementById('downloadMdFromCurriculumBtn');
  if (downloadMdFromCurriculumBtn) {
    downloadMdFromCurriculumBtn.addEventListener('click', triggerMarkdownDownload);
  }

  const downloadMarkdownBtn = document.getElementById('downloadMarkdownBtn');
  if (downloadMarkdownBtn) {
    downloadMarkdownBtn.addEventListener('click', triggerMarkdownDownload);
  }

  const copyMarkdownBtn = document.getElementById('copyMarkdownBtn');
  if (copyMarkdownBtn) {
    copyMarkdownBtn.addEventListener('click', copyMarkdownToClipboard);
  }

  function triggerMarkdownDownload() {
    window.location.href = '/api/admin/download-planning-md';
    showToast('📥 Descargando PLANEACION_3ER_TRIMESTRE_CAMBRIDGE_FLYERS_A2.md');
  }

  async function copyMarkdownToClipboard() {
    if (!planningMarkdownText) {
      showToast('⚠️ Esperando generación del documento...');
      return;
    }
    try {
      await navigator.clipboard.writeText(planningMarkdownText);
      showToast('✅ ¡Markdown copiado al portapapeles!');
    } catch (err) {
      console.error('Error al copiar:', err);
      showToast('❌ Error al copiar al portapapeles.');
    }
  }

  // Tab switching
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');
      tabButtons.forEach(b => b.classList.remove('active'));
      tabPanes.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const targetPane = document.getElementById(targetTab);
      if (targetPane) targetPane.classList.add('active');
    });
  });

  // Filter Listeners
  if (filterGrade) filterGrade.addEventListener('change', renderTable);
  if (filterExam) filterExam.addEventListener('change', renderTable);
  if (filterStatus) filterStatus.addEventListener('change', renderTable);
  if (searchStudent) searchStudent.addEventListener('input', renderTable);

  // Load All Admin Data (Submissions + Pedagogical Analysis + Markdown)
  async function loadAllAdminData() {
    try {
      const [resSubmissions, resAnalysis, resMarkdown] = await Promise.all([
        fetch('/api/admin/submissions').then(r => r.json()),
        fetch('/api/admin/pedagogical-analysis').then(r => r.json()),
        fetch('/api/admin/planning-markdown').then(r => r.json())
      ]);

      if (resSubmissions.success) {
        allStudents = resSubmissions.students || [];
        allSubmissions = resSubmissions.submissions || [];
        allProgress = resSubmissions.progress || {};

        calculateStats();
        renderTable();
      }

      if (resAnalysis.success && resAnalysis.analysis) {
        pedagogicalAnalysisData = resAnalysis.analysis;
        renderPedagogicalDiagnosis(pedagogicalAnalysisData);
        renderCurriculumPlan(pedagogicalAnalysisData.tenWeekCurriculum);
      }

      if (resMarkdown.success && resMarkdown.markdown) {
        planningMarkdownText = resMarkdown.markdown;
        renderMarkdownPreview(planningMarkdownText);
      }
    } catch (err) {
      console.error('Error cargando datos admin:', err);
      showToast('❌ Error al cargar datos del servidor');
    }
  }

  // ────────────────────────────────────────────────────────
  // TAB 1: CALCULAR STATS Y RENDERIZAR TABLA DE ESTUDIANTES
  // ────────────────────────────────────────────────────────
  function calculateStats() {
    const totalSt = allStudents.length;
    const readingSubs = allSubmissions.filter(s => s.examId <= 3);
    const listeningSubs = allSubmissions.filter(s => s.examId > 100);

    const statSt = document.getElementById('statTotalStudents');
    const statRWSub = document.getElementById('statReadingSubmissions');
    const statLSSub = document.getElementById('statListeningSubmissions');
    const statRWPctSub = document.getElementById('statReadingPctSub');
    const statLSPctSub = document.getElementById('statListeningPctSub');
    const statRWAvg = document.getElementById('statReadingAvg');
    const statLSAvg = document.getElementById('statListeningAvg');
    const statRWAvgPct = document.getElementById('statReadingAvgPct');
    const statLSAvgPct = document.getElementById('statListeningAvgPct');

    if (statSt) statSt.textContent = totalSt;
    if (statRWSub) statRWSub.textContent = readingSubs.length;
    if (statLSSub) statLSSub.textContent = listeningSubs.length;

    if (statRWPctSub) {
      const pct = totalSt > 0 ? Math.round((readingSubs.length / totalSt) * 100) : 0;
      statRWPctSub.textContent = `${pct}% de participación`;
    }
    if (statLSPctSub) {
      const pct = totalSt > 0 ? Math.round((listeningSubs.length / totalSt) * 100) : 0;
      statLSPctSub.textContent = `${pct}% de participación`;
    }

    if (statRWAvg) {
      if (readingSubs.length > 0) {
        const totalPts = readingSubs.reduce((acc, c) => acc + (c.autoScore || 0), 0);
        const avg = (totalPts / readingSubs.length).toFixed(1);
        const pct = Math.round((avg / 71) * 100);
        statRWAvg.textContent = `${avg} / 71`;
        if (statRWAvgPct) statRWAvgPct.textContent = `${pct}% de efectividad grupal`;
      } else {
        statRWAvg.textContent = '0 / 71';
        if (statRWAvgPct) statRWAvgPct.textContent = '0% de efectividad';
      }
    }

    if (statLSAvg) {
      if (listeningSubs.length > 0) {
        const totalPts = listeningSubs.reduce((acc, c) => acc + (c.autoScore || 0), 0);
        const avg = (totalPts / listeningSubs.length).toFixed(1);
        const pct = Math.round((avg / 25) * 100);
        statLSAvg.textContent = `${avg} / 25`;
        if (statLSAvgPct) statLSAvgPct.textContent = `${pct}% de efectividad grupal`;
      } else {
        statLSAvg.textContent = '0 / 25';
        if (statLSAvgPct) statLSAvgPct.textContent = '0% de efectividad';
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

      // Reading Column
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
              <button type="button" class="btn-secondary view-detail-btn" data-type="reading" data-user="${s.username}" data-exam="${eId}" style="padding: 0.2rem 0.55rem; font-size: 0.8rem; border-color: var(--warning); color: var(--warning);">🔍 Ver</button>
            </div>`;
        } else {
          rwContent = `<span style="color: var(--text-muted); font-size: 0.85rem;">⏳ Sin iniciar</span>`;
        }
      } else {
        rwContent = `<span style="color: var(--text-muted); font-size: 0.85rem;">⏳ Sin iniciar</span>`;
      }

      // Listening Column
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
              <button type="button" class="btn-secondary view-detail-btn" data-type="listening" data-user="${s.username}" data-exam="${eId}" style="padding: 0.2rem 0.55rem; font-size: 0.8rem; border-color:#c4b5fd; color:#5b21b6;">🔍 Ver</button>
            </div>`;
        } else {
          lsContent = `<span style="color: var(--text-muted); font-size: 0.85rem;">⏳ Sin iniciar</span>`;
        }
      } else {
        lsContent = `<span style="color: var(--text-muted); font-size: 0.85rem;">⏳ Sin iniciar</span>`;
      }

      // Actions Column
      const actionsHtml = `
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

    attachTableEventListeners();
  }

  function attachTableEventListeners() {
    // View detail buttons
    document.querySelectorAll('.view-detail-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const username = e.currentTarget.getAttribute('data-user');
        const examId = parseInt(e.currentTarget.getAttribute('data-exam'));
        const type = e.currentTarget.getAttribute('data-type');
        openDetailModal(username, examId, type);
      });
    });

    // Reassign select
    document.querySelectorAll('.reassign-select').forEach(sel => {
      sel.addEventListener('change', async (e) => {
        const username = e.target.getAttribute('data-user');
        const newExamId = e.target.value;
        try {
          const res = await fetch('/api/admin/student/reassign', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, examId: newExamId })
          });
          const data = await res.json();
          if (data.success) {
            showToast(`✅ Examen reasignado a Examen ${newExamId}`);
            loadAllAdminData();
          }
        } catch (err) {
          console.error(err);
          showToast('❌ Error reasignando examen.');
        }
      });
    });

    // Reset buttons
    document.querySelectorAll('.reset-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const username = e.currentTarget.getAttribute('data-user');
        const examId = e.currentTarget.getAttribute('data-exam');
        if (confirm(`¿Estás seguro de reiniciar el examen de "${username}"? Esto borrará sus respuestas para permitir un nuevo intento.`)) {
          try {
            const res = await fetch('/api/admin/reset', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ username, examId, section: 'both' })
            });
            const data = await res.json();
            if (data.success) {
              showToast('✅ Intento reiniciado con éxito.');
              loadAllAdminData();
            }
          } catch (err) {
            console.error(err);
            showToast('❌ Error al reiniciar.');
          }
        }
      });
    });
  }

  // ────────────────────────────────────────────────────────
  // TAB 2: DIAGNÓSTICO DE FALENCIAS PEDAGÓGICAS
  // ────────────────────────────────────────────────────────
  function renderPedagogicalDiagnosis(analysis) {
    if (!analysis) return;

    // 1. Diagnostic Banner KPIs
    const diagGlobalRwPct = document.getElementById('diagGlobalRwPct');
    const diagGlobalLsPct = document.getElementById('diagGlobalLsPct');
    if (diagGlobalRwPct) diagGlobalRwPct.textContent = `${analysis.metrics.avgRwPct}%`;
    if (diagGlobalLsPct) diagGlobalLsPct.textContent = `${analysis.metrics.avgLsPct}%`;

    // 2. Reading Parts Breakdown
    const readingPartsList = document.getElementById('readingPartsAnalyticsList');
    if (readingPartsList && analysis.partStats.reading) {
      readingPartsList.innerHTML = Object.keys(analysis.partStats.reading).map(k => {
        const p = analysis.partStats.reading[k];
        const colorClass = p.accuracyPct >= 80 ? 'emerald' : p.accuracyPct >= 50 ? 'amber' : 'rose';
        const badgeColor = p.accuracyPct >= 80 ? '#065f46; background: #d1fae5;' : p.accuracyPct >= 50 ? '#92400e; background: #fef3c7;' : '#991b1b; background: #fee2e2;';

        return `
          <div style="background: #f8fafc; padding: 1rem 1.25rem; border-radius: var(--border-radius-sm); border: 1px solid #e2e8f0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.25rem;">
              <strong style="font-size: 0.95rem; color: var(--text-main);">${p.name}</strong>
              <span style="font-weight: 800; font-size: 0.85rem; padding: 3px 10px; border-radius: 12px; ${badgeColor}">${p.accuracyPct}% Acierto</span>
            </div>
            <p style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 0.4rem;">${p.desc}</p>
            <div class="prog-track">
              <div class="prog-fill ${colorClass}" style="width: ${p.accuracyPct}%;"></div>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 0.78rem; color: var(--text-muted); margin-top: 0.35rem;">
              <span>Aciertos: <strong>${p.correctAttempts} / ${p.totalAttempts}</strong></span>
              <span>Tasa de Falla: <strong style="color: ${p.errorPct > 40 ? '#ef4444' : '#64748b'};">${p.errorPct}%</strong></span>
            </div>
          </div>
        `;
      }).join('');
    }

    // 3. Listening Parts Breakdown
    const listeningPartsList = document.getElementById('listeningPartsAnalyticsList');
    if (listeningPartsList && analysis.partStats.listening) {
      listeningPartsList.innerHTML = Object.keys(analysis.partStats.listening).map(k => {
        const p = analysis.partStats.listening[k];
        const colorClass = p.accuracyPct >= 80 ? 'indigo' : p.accuracyPct >= 50 ? 'amber' : 'rose';
        const badgeColor = p.accuracyPct >= 80 ? '#4338ca; background: #e0e7ff;' : p.accuracyPct >= 50 ? '#92400e; background: #fef3c7;' : '#991b1b; background: #fee2e2;';

        return `
          <div style="background: #f8fafc; padding: 1rem 1.25rem; border-radius: var(--border-radius-sm); border: 1px solid #e2e8f0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.25rem;">
              <strong style="font-size: 0.95rem; color: var(--text-main);">${p.name}</strong>
              <span style="font-weight: 800; font-size: 0.85rem; padding: 3px 10px; border-radius: 12px; ${badgeColor}">${p.accuracyPct}% Acierto</span>
            </div>
            <p style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 0.4rem;">${p.desc}</p>
            <div class="prog-track">
              <div class="prog-fill ${colorClass}" style="width: ${p.accuracyPct}%;"></div>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 0.78rem; color: var(--text-muted); margin-top: 0.35rem;">
              <span>Aciertos: <strong>${p.correctAttempts} / ${p.totalAttempts}</strong></span>
              <span>Tasa de Falla: <strong style="color: ${p.errorPct > 40 ? '#ef4444' : '#64748b'};">${p.errorPct}%</strong></span>
            </div>
          </div>
        `;
      }).join('');
    }

    // 4. Top Critical Failed Questions
    const topFlawsGrid = document.getElementById('topFlawsGrid');
    if (topFlawsGrid && analysis.topFailedQuestions) {
      topFlawsGrid.innerHTML = analysis.topFailedQuestions.map((q, idx) => {
        const severity = q.errorRate >= 80 ? 'critical' : q.errorRate >= 60 ? 'high' : 'medium';
        const badgeClass = q.errorRate >= 80 ? 'crit' : q.errorRate >= 60 ? 'hi' : 'med';
        const badgeText = q.errorRate >= 80 ? '🚨 Fallo Crítico' : q.errorRate >= 60 ? '⚠️ Fallo Alto' : '⚡ Falencia';

        return `
          <div class="flaw-card ${severity}">
            <div class="flaw-header">
              <div>
                <span class="flaw-badge ${badgeClass}">${badgeText} (${q.errorRate}%)</span>
                <h4 style="font-size: 0.95rem; margin-top: 0.4rem; color: var(--text-main);">
                  Examen ${q.examId} • ${q.partKey.toUpperCase()} (Preg. ${q.num})
                </h4>
              </div>
              <span style="font-size: 0.8rem; font-weight: 700; color: var(--text-muted);">#${idx + 1}</span>
            </div>

            <div class="flaw-question-box">
              <div style="font-size: 0.78rem; color: var(--text-muted); text-transform: uppercase; font-weight: 700; margin-bottom: 0.2rem;">Enunciado del Examen:</div>
              <em>"${q.text}"</em>
            </div>

            <div class="flaw-answers-comparison">
              <div class="flaw-ans-good">
                <div style="font-weight: 700; font-size: 0.75rem; text-transform: uppercase; margin-bottom: 0.2rem;">✓ Clave Correcta:</div>
                <code>${q.correctAnswer}</code>
              </div>
              <div class="flaw-ans-bad">
                <div style="font-weight: 700; font-size: 0.75rem; text-transform: uppercase; margin-bottom: 0.2rem;">✗ Respuestas Alumnos:</div>
                <span>${q.commonMistakes.join(', ') || 'En blanco'}</span>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    // 5. Taxonomy of Error Root Causes
    const taxonomyList = document.getElementById('taxonomyList');
    if (taxonomyList && analysis.keyWeaknessesTaxonomy) {
      taxonomyList.innerHTML = analysis.keyWeaknessesTaxonomy.map(w => {
        return `
          <div style="background: #f8fafc; border-left: 5px solid #0d9488; padding: 1.25rem; border-radius: var(--border-radius-sm); border-top: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; flex-wrap: wrap; gap: 0.5rem;">
              <h4 style="font-size: 1.05rem; color: var(--text-main);">${w.category}</h4>
              <span style="background: #fee2e2; color: #991b1b; padding: 3px 10px; border-radius: 12px; font-size: 0.8rem; font-weight: 800;">${w.severity}</span>
            </div>
            <p style="font-size: 0.9rem; color: #334155; margin-bottom: 0.75rem;"><strong>Diagnóstico de Impacto:</strong> ${w.impact}</p>
            
            <div style="margin-bottom: 0.75rem;">
              <div style="font-size: 0.8rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase; margin-bottom: 0.25rem;">Brechas Específicas:</div>
              <ul style="padding-left: 1.25rem; font-size: 0.88rem; color: #475569;">
                ${w.specificGaps.map(g => `<li>${g}</li>`).join('')}
              </ul>
            </div>

            <div style="background: #ecfdf5; border: 1px solid #a7f3d0; padding: 0.6rem 0.9rem; border-radius: 8px; font-size: 0.88rem; color: #065f46;">
              <strong>🎯 Plan de Intervención:</strong> ${w.remediationFocus}
            </div>
          </div>
        `;
      }).join('');
    }

    // 6. Student Tiers Container
    const studentTiersContainer = document.getElementById('studentTiersContainer');
    if (studentTiersContainer && analysis.categorizedStudents) {
      const { highRisk, mediumRisk, mastery } = analysis.categorizedStudents;

      studentTiersContainer.innerHTML = `
        <!-- High Risk Tier -->
        <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: var(--border-radius); padding: 1.25rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
            <h4 style="color: #991b1b; font-size: 1.1rem; display: flex; align-items: center; gap: 0.4rem;">
              <span>🔴</span> Soporte Prioritario (< 50%)
            </h4>
            <span style="background: #ef4444; color: white; padding: 3px 10px; border-radius: 12px; font-size: 0.8rem; font-weight: 800;">${highRisk.length} Alumnos</span>
          </div>
          <p style="font-size: 0.85rem; color: #7f1d1d; margin-bottom: 1rem;">
            Requieren acompañamiento estrecho en talleres remediales y práctica guiada con conteo de palabras y vocabulario básico.
          </p>
          <div style="display: flex; flex-direction: column; gap: 0.5rem; max-height: 380px; overflow-y: auto;">
            ${highRisk.map(s => `
              <div style="background: white; padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid #fee2e2; font-size: 0.88rem;">
                <div style="display: flex; justify-content: space-between;">
                  <strong>${s.fullName}</strong>
                  <span style="color: #ef4444; font-weight: 800;">${s.overallPct}%</span>
                </div>
                <div style="font-size: 0.78rem; color: #64748b; margin-top: 0.2rem;">
                  R&W: ${s.rwScore !== null ? s.rwScore + '/71' : 'Pendiente'} • Listening: ${s.lsScore !== null ? s.lsScore + '/25' : 'Pendiente'}
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Medium Risk Tier -->
        <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: var(--border-radius); padding: 1.25rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
            <h4 style="color: #92400e; font-size: 1.1rem; display: flex; align-items: center; gap: 0.4rem;">
              <span>🟡</span> Nivel Intermedio (50% - 79%)
            </h4>
            <span style="background: #f59e0b; color: white; padding: 3px 10px; border-radius: 12px; font-size: 0.8rem; font-weight: 800;">${mediumRisk.length} Alumnos</span>
          </div>
          <p style="font-size: 0.85rem; color: #78350f; margin-bottom: 1rem;">
            Grupo principal de la cohorte. Consolidación de tiempos verbales en pasado, conjunciones y escucha de distractores.
          </p>
          <div style="display: flex; flex-direction: column; gap: 0.5rem; max-height: 380px; overflow-y: auto;">
            ${mediumRisk.map(s => `
              <div style="background: white; padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid #fef3c7; font-size: 0.88rem;">
                <div style="display: flex; justify-content: space-between;">
                  <strong>${s.fullName}</strong>
                  <span style="color: #d97706; font-weight: 800;">${s.overallPct}%</span>
                </div>
                <div style="font-size: 0.78rem; color: #64748b; margin-top: 0.2rem;">
                  R&W: ${s.rwScore !== null ? s.rwScore + '/71' : 'Pendiente'} • Listening: ${s.lsScore !== null ? s.lsScore + '/25' : 'Pendiente'}
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Mastery Tier -->
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: var(--border-radius); padding: 1.25rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
            <h4 style="color: #166534; font-size: 1.1rem; display: flex; align-items: center; gap: 0.4rem;">
              <span>🟢</span> Nivel Avanzado A2+ (≥ 80%)
            </h4>
            <span style="background: #10b981; color: white; padding: 3px 10px; border-radius: 12px; font-size: 0.8rem; font-weight: 800;">${mastery.length} Alumnos</span>
          </div>
          <p style="font-size: 0.85rem; color: #14532d; margin-bottom: 1rem;">
            Desempeño sobresaliente. Asignación de retos de extensión de vocabulario, redacción creativa y transición a KET B1.
          </p>
          <div style="display: flex; flex-direction: column; gap: 0.5rem; max-height: 380px; overflow-y: auto;">
            ${mastery.map(s => `
              <div style="background: white; padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid #dcfce7; font-size: 0.88rem;">
                <div style="display: flex; justify-content: space-between;">
                  <strong>${s.fullName}</strong>
                  <span style="color: #10b981; font-weight: 800;">${s.overallPct}%</span>
                </div>
                <div style="font-size: 0.78rem; color: #64748b; margin-top: 0.2rem;">
                  R&W: ${s.rwScore !== null ? s.rwScore + '/71' : 'Pendiente'} • Listening: ${s.lsScore !== null ? s.lsScore + '/25' : 'Pendiente'}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }
  }

  // ────────────────────────────────────────────────────────
  // TAB 3: RENDERIZAR PLANEACIÓN CURRICULAR DE 10 SEMANAS
  // ────────────────────────────────────────────────────────
  function renderCurriculumPlan(weeks) {
    const accordion = document.getElementById('curriculumAccordion');
    if (!accordion || !weeks) return;

    accordion.innerHTML = weeks.map((w, idx) => {
      const isOpenDefault = idx === 0 ? 'open' : '';

      return `
        <div class="week-card ${isOpenDefault}" id="weekCard_${w.week}">
          <div class="week-header" onclick="toggleWeekAccordion(${w.week})">
            <div class="week-info">
              <span class="week-pill">Semana ${w.week}</span>
              <h3 style="font-size: 1.1rem; color: var(--text-main); margin: 0;">${w.title}</h3>
            </div>
            <div style="display: flex; align-items: center; gap: 0.75rem;">
              <span style="background: #e0e7ff; color: #4338ca; padding: 4px 10px; border-radius: 8px; font-weight: 700; font-size: 0.8rem;">
                ${w.skill}
              </span>
              <span class="accordion-arrow" style="font-size: 1.1rem; color: var(--text-muted); transition: transform 0.2s;">▼</span>
            </div>
          </div>

          <div class="week-body">
            <div style="background: #fff1f2; border: 1px solid #fecdd3; padding: 0.85rem 1.25rem; border-radius: var(--border-radius-sm); margin-bottom: 1.25rem; color: #9f1239; font-size: 0.92rem;">
              <strong>⚠️ Falencia Específica Diagnosticada:</strong> ${w.targetWeakness}
            </div>

            <div class="week-grid">
              <div class="week-detail-box">
                <h4>🎯 Objetivo Cambridge A2</h4>
                <p style="font-size: 0.9rem; color: #334155;">${w.cambridgeObjectives}</p>
              </div>

              <div class="week-detail-box">
                <h4>📚 Vocabulario Diana</h4>
                <p style="font-size: 0.9rem; color: #334155;">${w.targetVocabulary}</p>
              </div>

              <div class="week-detail-box">
                <h4>⚙️ Gramática y Sintaxis</h4>
                <p style="font-size: 0.9rem; color: #334155;">${w.targetGrammar}</p>
              </div>

              <div class="week-detail-box" style="border-left: 4px solid var(--primary); background: #f0fdfa;">
                <h4>💡 Módulo Interactivo para el Nuevo Software</h4>
                <p style="font-size: 0.9rem; color: #0f766e; font-weight: 600;">${w.interactiveAppModule}</p>
              </div>

              <div class="week-detail-box" style="grid-column: 1 / -1; background: #faf5ff; border-left: 4px solid #7c3aed;">
                <h4>📊 Criterio de Logro y Evaluación Formativa</h4>
                <p style="font-size: 0.9rem; color: #581c87; font-weight: 600;">${w.assessmentCriteria}</p>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  window.toggleWeekAccordion = function(weekNum) {
    const card = document.getElementById(`weekCard_${weekNum}`);
    if (card) {
      card.classList.toggle('open');
    }
  };

  // ────────────────────────────────────────────────────────
  // TAB 4: RENDERIZAR ESPECIFICACIÓN MARKDOWN
  // ────────────────────────────────────────────────────────
  function renderMarkdownPreview(markdownText) {
    const preview = document.getElementById('markdownPreviewContent');
    const countLabel = document.getElementById('mdCharCount');

    if (preview) {
      preview.textContent = markdownText;
    }
    if (countLabel) {
      const words = markdownText.trim().split(/\s+/).length;
      countLabel.textContent = `${markdownText.length.toLocaleString()} caracteres • ${words.toLocaleString()} palabras • Listo para descarga`;
    }
  }

  // ────────────────────────────────────────────────────────
  // MODAL DE DETALLE DE RESPUESTAS POR ALUMNO
  // ────────────────────────────────────────────────────────
  async function openDetailModal(username, examId, type) {
    const student = allStudents.find(s => s.username === username);
    const detailStudentName = document.getElementById('detailStudentName');
    const detailExamInfo = document.getElementById('detailExamInfo');
    const detailContent = document.getElementById('detailContent');

    if (detailStudentName) {
      detailStudentName.textContent = student ? `${student.firstName} ${student.lastName}` : username;
    }
    if (detailExamInfo) {
      detailExamInfo.textContent = `Detalle de Examen ${examId} (${type === 'listening' ? '🎧 Listening' : '📖 Reading & Writing'})`;
    }
    if (detailContent) {
      detailContent.innerHTML = '<p style="text-align: center; color: var(--text-muted); padding: 2rem;">Cargando respuestas...</p>';
    }

    if (detailModal) detailModal.style.display = 'flex';

    try {
      const url = type === 'listening' 
        ? `/api/progress/listening/${username}/${examId}`
        : `/api/progress/${username}/${examId}`;
      const res = await fetch(url);
      const data = await res.json();

      const examRes = await fetch(`/api/exams/${examId}`);
      const examData = await examRes.json();

      if (!examData.success || !examData.exam) {
        detailContent.innerHTML = '<p style="color: var(--danger);">No se pudo cargar la definición del examen.</p>';
        return;
      }

      const exam = examData.exam;
      const userAnswers = data.answers || {};

      let html = '';

      if (type === 'listening') {
        html += renderListeningBreakdown(exam, userAnswers);
      } else {
        html += renderReadingBreakdown(exam, userAnswers);
      }

      detailContent.innerHTML = html;
    } catch (err) {
      console.error(err);
      detailContent.innerHTML = '<p style="color: var(--danger);">Error al cargar las respuestas del estudiante.</p>';
    }
  }

  function renderReadingBreakdown(exam, userAns) {
    let out = '<div style="display: flex; flex-direction: column; gap: 1.5rem;">';

    // Parts 1 to 7
    for (let pNum = 1; pNum <= 7; pNum++) {
      const pKey = `part${pNum}`;
      const part = exam.parts[pKey];
      if (!part) continue;

      out += `
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: var(--border-radius-sm); padding: 1.25rem;">
          <h4 style="color: var(--primary-hover); margin-bottom: 0.75rem; font-size: 1.05rem;">
            Part ${pNum}: ${part.instructions || ''}
          </h4>
          <div style="display: flex; flex-direction: column; gap: 0.5rem;">
      `;

      if (part.questions && Array.isArray(part.questions)) {
        part.questions.forEach(q => {
          const uRaw = userAns[q.id] || '';
          const targets = (q.acceptableAnswers || (q.answer ? [q.answer] : [])).map(a => normalizeAnswer(a));
          const isCorrect = targets.includes(normalizeAnswer(uRaw));

          out += `
            <div style="background: ${isCorrect ? '#ecfdf5' : '#fff1f2'}; border: 1px solid ${isCorrect ? '#a7f3d0' : '#fecdd3'}; border-radius: 8px; padding: 0.6rem 0.9rem; display: flex; justify-content: space-between; align-items: center; font-size: 0.88rem; gap: 0.5rem;">
              <div>
                <strong>Item ${q.num}:</strong> ${q.text || q.statement || ''}
                <div style="margin-top: 0.25rem;">
                  <span style="color: ${isCorrect ? '#065f46' : '#991b1b'}; font-weight: 700;">Resp. Alumno: "${uRaw || '(en blanco)'}"</span>
                  ${!isCorrect ? `<span style="color: #065f46; margin-left: 0.75rem;">(Correcta: "${q.acceptableAnswers ? q.acceptableAnswers.join(' / ') : q.answer}")</span>` : ''}
                </div>
              </div>
              <span style="font-size: 1.2rem;">${isCorrect ? '✅' : '❌'}</span>
            </div>
          `;
        });
      }

      if (part.titleQuestion) {
        const tq = part.titleQuestion;
        const uRaw = userAns[tq.id] || '';
        const isCorrect = normalizeAnswer(uRaw) === normalizeAnswer(tq.answer);
        out += `
          <div style="background: ${isCorrect ? '#ecfdf5' : '#fff1f2'}; border: 1px solid ${isCorrect ? '#a7f3d0' : '#fecdd3'}; border-radius: 8px; padding: 0.6rem 0.9rem; display: flex; justify-content: space-between; align-items: center; font-size: 0.88rem;">
            <div>
              <strong>Story Title:</strong>
              <div>
                <span style="color: ${isCorrect ? '#065f46' : '#991b1b'}; font-weight: 700;">Resp. Alumno: "${uRaw || '(en blanco)'}"</span>
                ${!isCorrect ? `<span style="color: #065f46; margin-left: 0.75rem;">(Correcta: "${tq.answer}")</span>` : ''}
              </div>
            </div>
            <span style="font-size: 1.2rem;">${isCorrect ? '✅' : '❌'}</span>
          </div>
        `;
      }

      out += '</div></div>';
    }

    out += '</div>';
    return out;
  }

  function renderListeningBreakdown(exam, userAns) {
    if (!exam.listening) return '<p>No hay datos de listening disponibles para este examen.</p>';
    let out = '<div style="display: flex; flex-direction: column; gap: 1.5rem;">';

    Object.keys(exam.listening).forEach(lKey => {
      const part = exam.listening[lKey];
      if (!part || !part.questions) return;

      out += `
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: var(--border-radius-sm); padding: 1.25rem;">
          <h4 style="color: #7c3aed; margin-bottom: 0.75rem; font-size: 1.05rem;">
            ${part.title || lKey.toUpperCase()}: ${part.instructions || ''}
          </h4>
          <div style="display: flex; flex-direction: column; gap: 0.5rem;">
      `;

      part.questions.forEach((q, idx) => {
        const qId = `${lKey}_q${idx + 1}`;
        const uRaw = userAns[qId] || '';
        const targets = (q.acceptableAnswers || (q.answer ? [q.answer] : [])).map(a => normalizeAnswer(a));
        const isCorrect = targets.length > 0 && targets.includes(normalizeAnswer(uRaw));

        out += `
          <div style="background: ${isCorrect ? '#ecfdf5' : '#fff1f2'}; border: 1px solid ${isCorrect ? '#a7f3d0' : '#fecdd3'}; border-radius: 8px; padding: 0.6rem 0.9rem; display: flex; justify-content: space-between; align-items: center; font-size: 0.88rem; gap: 0.5rem;">
            <div>
              <strong>Item ${idx + 1}:</strong> ${q.question || q.text || ''}
              <div style="margin-top: 0.25rem;">
                <span style="color: ${isCorrect ? '#065f46' : '#991b1b'}; font-weight: 700;">Resp. Alumno: "${uRaw || '(en blanco)'}"</span>
                ${!isCorrect ? `<span style="color: #065f46; margin-left: 0.75rem;">(Correcta: "${q.acceptableAnswers ? q.acceptableAnswers.join(' / ') : q.answer}")</span>` : ''}
              </div>
            </div>
            <span style="font-size: 1.2rem;">${isCorrect ? '✅' : '❌'}</span>
          </div>
        `;
      });

      out += '</div></div>';
    });

    out += '</div>';
    return out;
  }

  function normalizeAnswer(str) {
    if (!str) return '';
    let clean = String(str).trim().toLowerCase();
    clean = clean.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    clean = clean.replace(/[\s.,!?;:'"/\-\\_()+]+/g, ' ').trim();
    return clean;
  }

  // Modal close listeners
  if (detailCloseBtn) {
    detailCloseBtn.addEventListener('click', () => {
      if (detailModal) detailModal.style.display = 'none';
    });
  }

  if (detailModal) {
    detailModal.addEventListener('click', (e) => {
      if (e.target === detailModal) detailModal.style.display = 'none';
    });
  }

  // Toast Helper
  function showToast(msg) {
    const existing = document.querySelector('.toast-msg');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast-msg';
    toast.textContent = msg;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'slideUp 0.3s ease reverse forwards';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }
});
