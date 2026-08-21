document.addEventListener('DOMContentLoaded', () => {
  let currentStudent = null;
  let currentExam = null;
  let userAnswers = {};
  let currentPart = 1;
  let autoSaveTimer = null;
  let isSubmitted = false;

  // Elementos DOM
  const userName = document.getElementById('userName');
  const userGrade = document.getElementById('userGrade');
  const userAvatar = document.getElementById('userAvatar');
  const examTitle = document.getElementById('examTitle');
  const saveStatus = document.getElementById('saveStatus');
  const partContentContainer = document.getElementById('partContentContainer');
  const partIndicator = document.getElementById('partIndicator');
  const prevPartBtn = document.getElementById('prevPartBtn');
  const nextPartBtn = document.getElementById('nextPartBtn');

  const imageModal = document.getElementById('imageModal');
  const modalImg = document.getElementById('modalImg');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const resultsModal = document.getElementById('resultsModal');

  const autosaveBar = document.getElementById('autosave-bar');
  const autosaveTime = document.getElementById('autosave-time');
  const toastMsg = document.getElementById('toast-msg');

  function showToast(msg, bg = '#0f766e') {
    if (!toastMsg) return;
    toastMsg.textContent = msg;
    toastMsg.style.background = bg;
    toastMsg.style.display = 'block';
    setTimeout(() => {
      toastMsg.style.display = 'none';
    }, 3000);
  }

  // 1. Verificación de sesión
  function checkSession() {
    const raw = localStorage.getItem('flyers_student');
    if (!raw) {
      window.location.href = '/';
      return;
    }
    currentStudent = JSON.parse(raw);
    userName.textContent = currentStudent.fullName;
    userGrade.textContent = `${currentStudent.grade} • Examen ${currentStudent.assignedExamId}`;
    userAvatar.textContent = currentStudent.firstName.charAt(0).toUpperCase();

    initExam();
  }

  // 2. Inicializar Examen y Progreso
  async function initExam() {
    try {
      const resExam = await fetch(`/api/exams/${currentStudent.assignedExamId}`);
      const dataExam = await resExam.json();

      if (!dataExam.success || !dataExam.exam) {
        alert('No se pudo cargar la información del examen.');
        window.location.href = '/';
        return;
      }
      currentExam = dataExam.exam;
      examTitle.textContent = `${currentExam.title} (Reading & Writing)`;

      const resProg = await fetch(`/api/progress/${currentStudent.username}/${currentStudent.assignedExamId}`);
      const dataProg = await resProg.json();

      userAnswers = (dataProg.submission && dataProg.submission.answers) ||
                    (dataProg.progress && dataProg.progress.answers) ||
                    dataProg.answers || {};
      startAutoSaveInterval();

      setupTabNavigation();
      renderPart(currentPart);
    } catch (err) {
      console.error('Error inicializando examen:', err);
      alert('Error de conexión al cargar el examen.');
    }
  }

  function startAutoSaveInterval() {
    autoSaveTimer = setInterval(() => {
      saveProgressSilent(false);
    }, 10000);
  }

  async function saveProgressSilent(isManual = false) {
    if (!currentStudent) return;
    try {
      saveStatus.textContent = '🔄 Guardando...';
      const res = await fetch('/api/progress/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: currentStudent.username,
          examId: currentStudent.assignedExamId,
          answers: userAnswers
        })
      });
      const data = await res.json();
      if (data.success) {
        saveStatus.textContent = '🟢 Guardado';
        const nowTime = new Date().toLocaleTimeString();
        if (autosaveBar && autosaveTime) {
          autosaveTime.textContent = nowTime;
          autosaveBar.style.display = 'block';
        }
        if (isManual) showToast('✅ Progreso guardado correctamente.');
      } else {
        saveStatus.textContent = '⚠️ Error al guardar';
        if (isManual) showToast('⚠️ Error al guardar progreso', '#ef4444');
      }
    } catch (err) {
      saveStatus.textContent = '⚠️ Sin conexión';
      if (isManual) showToast('⚠️ Sin conexión con el servidor', '#ef4444');
    }
  }

  // 3. Renderizado de Partes
  function setupTabNavigation() {
    partsNav.innerHTML = '';
    const totalParts = 7;

    for (let i = 1; i <= totalParts; i++) {
      const partKey = `part${i}`;
      const partData = currentExam[partKey];
      let qCount = 0;
      if (partData && partData.questions) {
        qCount = partData.questions.length + (partData.titleQuestion ? 1 : 0);
      }

      const btn = document.createElement('button');
      btn.className = `part-tab-btn ${i === currentPart ? 'active' : ''}`;
      btn.textContent = `Part ${i} (${qCount} Qs)`;
      btn.setAttribute('data-part', i);
      btn.addEventListener('click', () => switchPart(i));
      partsNav.appendChild(btn);
    }
  }

  function switchPart(partNum) {
    currentPart = partNum;
    document.querySelectorAll('.part-tab-btn').forEach(btn => {
      btn.classList.toggle('active', parseInt(btn.getAttribute('data-part')) === currentPart);
    });

    partIndicator.textContent = `Parte ${currentPart} de 7`;
    prevPartBtn.disabled = currentPart === 1;
    nextPartBtn.disabled = currentPart === 7;

    renderPart(currentPart);
    window.scrollTo({ top: 120, behavior: 'smooth' });
  }

  prevPartBtn.addEventListener('click', () => {
    if (currentPart > 1) switchPart(currentPart - 1);
  });

  nextPartBtn.addEventListener('click', () => {
    if (currentPart < 7) switchPart(currentPart + 1);
  });

  function renderPart(partNum) {
    const partKey = `part${partNum}`;
    const partData = currentExam[partKey];

    if (!partData) {
      partContentContainer.innerHTML = `<div class="exam-card"><p>Parte no disponible.</p></div>`;
      return;
    }

    switch (partNum) {
      case 1: renderPart1(partData); break;
      case 2: renderPart2(partData); break;
      case 3: renderPart3(partData); break;
      case 4: renderPart4(partData); break;
      case 5: renderPart5(partData); break;
      case 6: renderPart6(partData); break;
      case 7: renderPart7(partData); break;
      default:
        partContentContainer.innerHTML = `<div class="exam-card"><p>Parte no encontrada.</p></div>`;
    }
  }

  // PART 1
  function renderPart1(part) {
    let wordBankHtml = part.wordList.map(w => `<span class="word-chip">${w}</span>`).join('');

    let questionsHtml = part.questions.map(q => {
      const currentVal = userAnswers[q.id] || '';
      let optionsHtml = `<option value="">-- Selecciona una palabra (${part.wordList.length} opciones) --</option>`;
      part.wordList.forEach(w => {
        const sel = currentVal === w ? 'selected' : '';
        optionsHtml += `<option value="${w}" ${sel}>${w}</option>`;
      });

      return `
        <div class="question-row">
          <div class="question-text">
            <strong>${q.num}.</strong> ${q.text}
          </div>
          <div class="answer-input">
            <select class="form-select answer-field" data-qid="${q.id}">
              ${optionsHtml}
            </select>
          </div>
        </div>
      `;
    }).join('');

    partContentContainer.innerHTML = `
      <div class="exam-card">
        <div class="part-header">
          <h2 class="part-title">Part 1 (${part.questions.length} questions)</h2>
          <p class="part-instructions">${part.instructions}</p>
        </div>
        <div class="word-bank">${wordBankHtml}</div>
        <div>${questionsHtml}</div>
      </div>
    `;
    bindInputs();
  }

  // PART 2
  function renderPart2(part) {
    let questionsHtml = part.questions.map(q => {
      const currentVal = (userAnswers[q.id] || '').toLowerCase();
      const yesSel = currentVal === 'yes' ? 'selected' : '';
      const noSel = currentVal === 'no' ? 'selected' : '';

      return `
        <div class="question-row">
          <div class="question-text">
            <strong>${q.num}.</strong> ${q.text}
          </div>
          <div class="yes-no-group">
            <button type="button" class="btn-yesno yes ${yesSel}" data-qid="${q.id}" data-val="yes">YES</button>
            <button type="button" class="btn-yesno no ${noSel}" data-qid="${q.id}" data-val="no">NO</button>
          </div>
        </div>
      `;
    }).join('');

    partContentContainer.innerHTML = `
      <div class="exam-card">
        <div class="part-header">
          <h2 class="part-title">Part 2 (${part.questions.length} questions)</h2>
          <p class="part-instructions">${part.instructions}</p>
        </div>
        <div class="part2-image-container">
          <button class="btn-zoom" id="openZoomBtn">🔍 Ampliar Imagen</button>
          <img src="${part.image}" alt="Flyers Part 2 Image" class="part2-img" id="part2Image">
        </div>
        <div>${questionsHtml}</div>
      </div>
    `;

    const openZoomBtn = document.getElementById('openZoomBtn');
    const part2Image = document.getElementById('part2Image');
    const openModal = () => {
      modalImg.src = part.image;
      imageModal.classList.add('active');
    };
    if (openZoomBtn) openZoomBtn.addEventListener('click', openModal);
    if (part2Image) part2Image.addEventListener('click', openModal);

    document.querySelectorAll('.btn-yesno').forEach(btn => {
      btn.addEventListener('click', () => {
        const qid = btn.getAttribute('data-qid');
        const val = btn.getAttribute('data-val');
        userAnswers[qid] = val;
        const parent = btn.parentElement;
        parent.querySelectorAll('.btn-yesno').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        saveProgressSilent(false);
      });
    });
  }

  // PART 3
  function renderPart3(part) {
    let questionsHtml = part.questions.map(q => {
      const currentVal = userAnswers[q.id] || '';
      let selectHtml = `<option value="">-- Elige la respuesta --</option>`;
      Object.keys(part.options).forEach(optKey => {
        const sel = currentVal === optKey ? 'selected' : '';
        selectHtml += `<option value="${optKey}" ${sel}>${optKey}: ${part.options[optKey]}</option>`;
      });
      return `
        <div class="question-row">
          <div class="question-text">
            <strong>${q.num}. ${q.speaker}:</strong> ${q.text}
          </div>
          <div class="answer-input">
            <select class="form-select answer-field" data-qid="${q.id}">
              ${selectHtml}
            </select>
          </div>
        </div>
      `;
    }).join('');

    partContentContainer.innerHTML = `
      <div class="exam-card">
        <div class="part-header">
          <h2 class="part-title">Part 3 (${part.questions.length} questions)</h2>
          <p class="part-instructions">${part.instructions}</p>
        </div>
        <div>${questionsHtml}</div>
      </div>
    `;
    bindInputs();
  }

  // PART 4
  function renderPart4(part) {
    let questionsHtml = part.questions.map(q => {
      const currentVal = userAnswers[q.id] || '';
      let selectOptions = `<option value="">-- Palabra (${q.num}) --</option>`;
      part.wordList.forEach(w => {
        const sel = currentVal === w ? 'selected' : '';
        selectOptions += `<option value="${w}" ${sel}>${w}</option>`;
      });
      return `
        <div class="question-row">
          <div class="question-text">
            <strong>Espacio (${q.num}):</strong> Selección para número (${q.num})
          </div>
          <div class="answer-input">
            <select class="form-select answer-field" data-qid="${q.id}">
              ${selectOptions}
            </select>
          </div>
        </div>
      `;
    }).join('');

    const tq = part.titleQuestion;
    const currentTitleVal = userAnswers[tq.id] || '';
    let titleOptionsHtml = tq.options.map((opt) => {
      const checked = currentTitleVal === opt ? 'checked' : '';
      return `
        <label style="display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 1rem; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: var(--border-radius-sm); cursor: pointer; margin-bottom: 0.5rem;">
          <input type="radio" name="${tq.id}" class="answer-radio" data-qid="${tq.id}" value="${opt}" ${checked}>
          <span style="font-weight: 600; color: var(--text-main);">${opt}</span>
        </label>
      `;
    }).join('');

    partContentContainer.innerHTML = `
      <div class="exam-card">
        <div class="part-header">
          <h2 class="part-title">Part 4</h2>
          <p class="part-instructions">${part.instructions}</p>
        </div>
        <div>${questionsHtml}</div>
        <div style="margin-top: 2rem;"><h4>${tq.text}</h4>${titleOptionsHtml}</div>
      </div>
    `;
    bindInputs();
  }

  // PART 5
  function renderPart5(part) {
    let questionsHtml = part.questions.map(q => {
      const currentVal = userAnswers[q.id] || '';
      return `
        <div class="question-row">
          <div class="question-text">
            <strong>${q.num}.</strong> ${q.text}
          </div>
          <div class="answer-input">
            <input type="text" class="form-control answer-field" data-qid="${q.id}" value="${currentVal}" placeholder="1, 2, 3 o 4 palabras">
          </div>
        </div>
      `;
    }).join('');

    let paragraphsHtml = (part.paragraphs || []).map((p, i) => `
      <div style="background: #f8fafc; border-left: 4px solid var(--primary); padding: 1.5rem; border-radius: var(--border-radius-sm); margin-bottom: 1.5rem; font-size: 1.05rem; line-height: 1.8;">
        <h4 style="color: var(--primary-hover); margin-bottom: 0.5rem;">Párrafo ${i+1}:</h4>
        ${p}
      </div>
    `).join('');

    partContentContainer.innerHTML = `
      <div class="exam-card">
        <div class="part-header">
          <h2 class="part-title">Part 5 (${part.questions.length} questions)</h2>
          <p class="part-instructions">${part.instructions}</p>
        </div>
        <h3 style="color: var(--primary-hover); margin-bottom: 1rem;">${part.title}</h3>
        ${paragraphsHtml}
        <div>${questionsHtml}</div>
      </div>
    `;
    bindInputs();
  }

  // PART 6
  function renderPart6(part) {
    let questionsHtml = part.questions.map(q => {
      const currentVal = userAnswers[q.id] || '';
      let selectHtml = `<option value="">-- Opción --</option>`;
      q.options.forEach(opt => {
        const sel = currentVal === opt ? 'selected' : '';
        selectHtml += `<option value="${opt}" ${sel}>${opt}</option>`;
      });
      return `
        <div class="question-row">
          <div class="question-text">
            <strong>${q.num}.</strong> ${q.text}
          </div>
          <div class="answer-input">
            <select class="form-select answer-field" data-qid="${q.id}">
              ${selectHtml}
            </select>
          </div>
        </div>
      `;
    }).join('');

    partContentContainer.innerHTML = `
      <div class="exam-card">
        <div class="part-header">
          <h2 class="part-title">Part 6 (${part.questions.length} questions)</h2>
          <p class="part-instructions">${part.instructions}</p>
        </div>
        <div>${questionsHtml}</div>
      </div>
    `;
    bindInputs();
  }

  // PART 7
  function renderPart7(part) {
    let questionsHtml = part.questions.map(q => {
      const currentVal = userAnswers[q.id] || '';
      return `
        <div class="question-row">
          <div class="question-text">
            <strong>${q.num}.</strong> ${q.text}
          </div>
          <div class="answer-input">
            <input type="text" class="form-control answer-field" data-qid="${q.id}" value="${currentVal}" placeholder="Escribe 1 palabra">
          </div>
        </div>
      `;
    }).join('');

    partContentContainer.innerHTML = `
      <div class="exam-card">
        <div class="part-header">
          <h2 class="part-title">Part 7 (${part.questions.length} questions)</h2>
          <p class="part-instructions">${part.instructions}</p>
        </div>
        <div>${questionsHtml}</div>
      </div>
    `;
    bindInputs();
  }

  function bindInputs() {
    document.querySelectorAll('.answer-field').forEach(input => {
      input.addEventListener('change', () => {
        const qid = input.getAttribute('data-qid');
        userAnswers[qid] = input.value.trim();
        saveProgressSilent(false);
      });
      input.addEventListener('input', () => {
        const qid = input.getAttribute('data-qid');
        userAnswers[qid] = input.value.trim();
      });
    });

    document.querySelectorAll('.answer-radio').forEach(radio => {
      radio.addEventListener('change', () => {
        const qid = radio.getAttribute('data-qid');
        userAnswers[qid] = radio.value;
        saveProgressSilent(false);
      });
    });
  }

  // Submit Exam Function
  async function submitExam() {
    const confirmSubmit = confirm('¿Deseas entregar tu examen de Reading & Writing y calcular tu puntaje? Podrás seguir revisando o modificando tus respuestas después si lo necesitas.');
    if (!confirmSubmit) return;

    try {
      saveStatus.textContent = '🔄 Entregando...';
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: currentStudent.username,
          examId: currentStudent.assignedExamId,
          answers: userAnswers
        })
      });
      const data = await res.json();

      if (data.success && data.result) {
        showSubmittedState({
          autoScore: data.result.score,
          maxAutoScore: data.result.maxScore
        });
      } else {
        alert(data.message || 'Error entregando el examen.');
      }
    } catch (err) {
      console.error('Error al entregar examen:', err);
      alert('Error de red al entregar el examen.');
    }
  }

  function showSubmittedState(submission) {
    saveStatus.textContent = '🟢 Entregado y Guardado';
    saveStatus.style.color = 'var(--success)';
    
    const submitTop = document.getElementById('submitBtnTop');
    const submitBtm = document.getElementById('submitBtnBottom');
    if (submitTop) { submitTop.disabled = false; submitTop.textContent = '🚀 Actualizar Entrega'; }
    if (submitBtm) { submitBtm.disabled = false; submitBtm.textContent = '🚀 Actualizar Entrega'; }

    if (submission) {
      const score = submission.autoScore !== undefined ? submission.autoScore : 0;
      const maxScore = submission.maxAutoScore || 71;
      const pct = Math.round((score / maxScore) * 100);

      document.getElementById('scoreDisplay').textContent = `${score} / ${maxScore}`;
      document.getElementById('percentageDisplay').textContent = `${pct}% de aciertos`;
      resultsModal.classList.add('active');
    }
  }

  // Event Listeners
  const saveHeaderBtn = document.getElementById('saveProgressBtnHeader');
  const saveStickyBtn = document.getElementById('saveProgressBtnSticky');
  if (saveHeaderBtn) saveHeaderBtn.addEventListener('click', () => saveProgressSilent(true));
  if (saveStickyBtn) saveStickyBtn.addEventListener('click', () => saveProgressSilent(true));

  document.getElementById('submitBtnTop').addEventListener('click', submitExam);
  document.getElementById('submitBtnBottom').addEventListener('click', submitExam);

  modalCloseBtn.addEventListener('click', () => imageModal.classList.remove('active'));

  const closeResultsModalBtn = document.getElementById('closeResultsModalBtn');
  if (closeResultsModalBtn) {
    closeResultsModalBtn.addEventListener('click', () => {
      resultsModal.classList.remove('active');
    });
  }

  document.getElementById('finishExamBtn').addEventListener('click', () => {
    window.location.href = '/';
  });

  checkSession();
});
