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

      if (dataProg.status === 'submitted') {
        isSubmitted = true;
        userAnswers = dataProg.submission ? dataProg.submission.answers : (dataProg.progress ? dataProg.progress.answers : {});
        showSubmittedState(dataProg.submission || dataProg.progress);
      } else {
        userAnswers = (dataProg.answers || (dataProg.progress ? dataProg.progress.answers : {})) || {};
        startAutoSaveInterval();
      }

      setupTabNavigation();
      renderPart(currentPart);
    } catch (err) {
      console.error('Error inicializando examen:', err);
      alert('Error de conexión al cargar el examen.');
    }
  }

  // Auto-Save Interval (sin límite de tiempo)
  function startAutoSaveInterval() {
    autoSaveTimer = setInterval(() => {
      saveProgressSilent(false);
    }, 10000);
  }

  async function saveProgressSilent(isManual = false) {
    if (isSubmitted || !currentStudent) return;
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
        if (isManual) {
          showToast('✅ Progreso guardado manualmente.');
        }
      } else {
        saveStatus.textContent = '⚠️ Error al guardar';
        if (isManual) showToast('⚠️ Error al guardar progreso', '#ef4444');
      }
    } catch (e) {
      saveStatus.textContent = '⚠️ Sin conexión';
      if (isManual) showToast('⚠️ Sin conexión con el servidor', '#ef4444');
    }
  }

  // Navegación de pestañas (Tabs 1 a 7)
  function setupTabNavigation() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const partNum = parseInt(btn.getAttribute('data-part'));
        switchTab(partNum);
      });
    });

    if (prevPartBtn) {
      prevPartBtn.addEventListener('click', () => {
        if (currentPart > 1) {
          switchTab(currentPart - 1);
        }
      });
    }

    if (nextPartBtn) {
      nextPartBtn.addEventListener('click', () => {
        if (currentPart < 7) {
          switchTab(currentPart + 1);
        }
      });
    }
  }

  function switchTab(partNum) {
    currentPart = partNum;
    document.querySelectorAll('.tab-btn').forEach(b => {
      const p = parseInt(b.getAttribute('data-part'));
      b.classList.toggle('active', p === currentPart);
    });

    if (partIndicator) {
      partIndicator.textContent = `Parte ${currentPart} de 7`;
    }

    if (prevPartBtn) prevPartBtn.disabled = currentPart === 1;
    if (nextPartBtn) nextPartBtn.disabled = currentPart === 7;

    renderPart(currentPart);
    window.scrollTo({ top: 120, behavior: 'smooth' });
  }

  // Renderizar la parte seleccionada
  function renderPart(partNum) {
    if (!currentExam || !currentExam.parts) return;
    const parts = currentExam.parts;

    switch (partNum) {
      case 1: renderPart1(parts.part1); break;
      case 2: renderPart2(parts.part2); break;
      case 3: renderPart3(parts.part3); break;
      case 4: renderPart4(parts.part4); break;
      case 5: renderPart5(parts.part5); break;
      case 6: renderPart6(parts.part6); break;
      case 7: renderPart7(parts.part7); break;
      default: partContentContainer.innerHTML = '<div>Parte no encontrada</div>';
    }
  }

  // PART 1
  function renderPart1(part) {
    let wordBankHtml = part.wordList.map(w => `<span class="word-chip">${w}</span>`).join('');
    
    let questionsHtml = part.questions.map(q => {
      const currentVal = userAnswers[q.id] || '';
      let optionsHtml = `<option value="">-- Elige la palabra correcta --</option>`;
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
            <select class="form-select answer-field" data-qid="${q.id}" ${isSubmitted ? 'disabled' : ''}>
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

        <div style="margin-bottom: 1rem;">
          <strong style="color: var(--primary-hover); font-size: 0.95rem;">Ejemplo:</strong>
          <span style="color: var(--text-muted);">${part.example.question} ➔ <strong>${part.example.answer}</strong></span>
        </div>

        <div class="word-bank">
          <div style="width: 100%; margin-bottom: 0.5rem; font-weight: 700; color: var(--primary-hover); font-size: 0.9rem;">
            📦 PALABRAS DISPONIBLES:
          </div>
          ${wordBankHtml}
        </div>

        <div>
          ${questionsHtml}
        </div>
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
            <button type="button" class="btn-yesno yes ${yesSel}" data-qid="${q.id}" data-val="yes" ${isSubmitted ? 'disabled' : ''}>YES</button>
            <button type="button" class="btn-yesno no ${noSel}" data-qid="${q.id}" data-val="no" ${isSubmitted ? 'disabled' : ''}>NO</button>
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

        <div style="margin-bottom: 1.5rem; background: var(--bg-light); padding: 1rem; border-radius: var(--border-radius-sm);">
          <strong style="color: var(--primary-hover);">Ejemplos:</strong>
          <ul style="margin-left: 1.5rem; margin-top: 0.5rem; color: var(--text-muted);">
            ${part.examples.map(ex => `<li>${ex.statement} ➔ <strong>${ex.answer}</strong></li>`).join('')}
          </ul>
        </div>

        <div>
          ${questionsHtml}
        </div>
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
        if (isSubmitted) return;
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
    let optionsListHtml = Object.keys(part.options).map(key => `
      <div style="margin-bottom: 0.5rem; font-size: 0.95rem;">
        <strong style="color: var(--primary-hover);">${key}:</strong> ${part.options[key]}
      </div>
    `).join('');

    let questionsHtml = part.questions.map(q => {
      const currentVal = userAnswers[q.id] || '';
      let selectHtml = `<option value="">-- Elige la respuesta (A-J) --</option>`;
      Object.keys(part.options).forEach(optKey => {
        if (optKey === part.example.letter) return;
        const sel = currentVal === optKey ? 'selected' : '';
        selectHtml += `<option value="${optKey}" ${sel}>${optKey}: ${part.options[optKey]}</option>`;
      });

      return `
        <div class="question-row">
          <div class="question-text">
            <strong>${q.num}. ${q.speaker}:</strong> ${q.text}
          </div>
          <div class="answer-input">
            <select class="form-select answer-field" data-qid="${q.id}" ${isSubmitted ? 'disabled' : ''}>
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

        <div style="margin-bottom: 1.5rem; background: var(--primary-light); padding: 1rem; border-radius: var(--border-radius-sm);">
          <strong style="color: var(--primary-hover);">Ejemplo:</strong>
          <p style="margin-top: 0.25rem;"><strong>${part.example.speaker}:</strong> ${part.example.text}</p>
          <p style="color: #0f766e; font-weight: 700;">Helen: [ ${part.example.letter} ] - ${part.example.response}</p>
        </div>

        <div style="background: white; border: 2px solid #e2e8f0; border-radius: var(--border-radius-sm); padding: 1.25rem; margin-bottom: 1.5rem;">
          <h4 style="color: var(--primary-hover); margin-bottom: 0.75rem;">Respuestas (A-J):</h4>
          ${optionsListHtml}
        </div>

        <div>
          ${questionsHtml}
        </div>
      </div>
    `;

    bindInputs();
  }

  // PART 4
  function renderPart4(part) {
    let wordBankHtml = part.wordList.map(w => `<span class="word-chip">${w}</span>`).join('');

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
            <select class="form-select answer-field" data-qid="${q.id}" ${isSubmitted ? 'disabled' : ''}>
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
          <input type="radio" name="${tq.id}" class="answer-radio" data-qid="${tq.id}" value="${opt}" ${checked} ${isSubmitted ? 'disabled' : ''}>
          <span style="font-weight: 600; color: var(--text-main);">${opt}</span>
        </label>
      `;
    }).join('');

    const totalQCount = (part.questions ? part.questions.length : 0) + (part.titleQuestion ? 1 : 0);

    partContentContainer.innerHTML = `
      <div class="exam-card">
        <div class="part-header">
          <h2 class="part-title">Part 4 (${totalQCount} questions)</h2>
          <p class="part-instructions">${part.instructions}</p>
        </div>

        <div class="word-bank">
          <div style="width: 100%; margin-bottom: 0.5rem; font-weight: 700; color: var(--primary-hover);">
            📦 BANCO DE PALABRAS:
          </div>
          ${wordBankHtml}
        </div>

        <div style="background: #f8fafc; border-left: 4px solid var(--primary); padding: 1.5rem; border-radius: var(--border-radius-sm); margin-bottom: 2rem; font-size: 1.05rem; line-height: 1.8;">
          ${part.storyText}
        </div>

        <h4 style="color: var(--primary-hover); margin-bottom: 1rem;">Selecciona las palabras para cada espacio:</h4>
        ${questionsHtml}

        <div style="margin-top: 2rem; padding-top: 1.5rem; border-top: 2px solid #e2e8f0;">
          <h4 style="color: var(--primary-hover); margin-bottom: 1rem;">(${totalQCount}) ${tq.text}</h4>
          ${titleOptionsHtml}
        </div>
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
            <input type="text" class="form-control answer-field" data-qid="${q.id}" value="${currentVal}" placeholder="1, 2, 3 o 4 palabras" ${isSubmitted ? 'disabled' : ''}>
          </div>
        </div>
      `;
    }).join('');

    partContentContainer.innerHTML = `
      <div class="exam-card">
        <div class="part-header">
          <h2 class="part-title">Part 5 (${part.questions.length} questions)</h2>
          <p class="part-instructions">${part.instructions}</p>
        </div>

        <h3 style="color: var(--primary-hover); margin-bottom: 1rem;">${part.storyTitle || 'Story'}</h3>
        <div style="background: #f8fafc; border-left: 4px solid var(--primary); padding: 1.5rem; border-radius: var(--border-radius-sm); margin-bottom: 1.5rem; font-size: 1.05rem; white-space: pre-line;">
          ${part.storyText}
        </div>

        <div style="margin-bottom: 1.5rem; background: var(--bg-light); padding: 1rem; border-radius: var(--border-radius-sm);">
          <strong style="color: var(--primary-hover);">Ejemplos:</strong>
          <ul style="margin-left: 1.5rem; margin-top: 0.5rem; color: var(--text-muted);">
            ${part.examples.map(ex => `<li>${ex}</li>`).join('')}
          </ul>
        </div>

        <div>
          ${questionsHtml}
        </div>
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
            <select class="form-select answer-field" data-qid="${q.id}" ${isSubmitted ? 'disabled' : ''}>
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

        <h3 style="color: var(--primary-hover); margin-bottom: 0.5rem;">${part.title}</h3>
        <div style="margin-bottom: 1.5rem; color: var(--text-muted);">
          <strong>Ejemplo:</strong> ${part.example.text} ➔ <strong>${part.example.answer}</strong>
        </div>

        <div>
          ${questionsHtml}
        </div>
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
            <input type="text" class="form-control answer-field" data-qid="${q.id}" value="${currentVal}" placeholder="Escribe 1 palabra" ${isSubmitted ? 'disabled' : ''}>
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

        <div style="margin-bottom: 1.5rem; background: var(--bg-light); padding: 1rem; border-radius: var(--border-radius-sm);">
          <strong style="color: var(--primary-hover);">Ejemplo:</strong> ${part.example.text} ➔ <strong>${part.example.answer}</strong>
        </div>

        <div>
          ${questionsHtml}
        </div>
      </div>
    `;

    bindInputs();
  }

  function bindInputs() {
    document.querySelectorAll('.answer-field').forEach(input => {
      input.addEventListener('change', () => {
        if (isSubmitted) return;
        const qid = input.getAttribute('data-qid');
        userAnswers[qid] = input.value.trim();
        saveProgressSilent(false);
      });
      input.addEventListener('input', () => {
        if (isSubmitted) return;
        const qid = input.getAttribute('data-qid');
        userAnswers[qid] = input.value.trim();
      });
    });

    document.querySelectorAll('.answer-radio').forEach(radio => {
      radio.addEventListener('change', () => {
        if (isSubmitted) return;
        const qid = radio.getAttribute('data-qid');
        userAnswers[qid] = radio.value;
        saveProgressSilent(false);
      });
    });
  }

  // Submit Exam Function
  async function submitExam() {
    if (isSubmitted) return;

    const confirmSubmit = confirm('¿Estás seguro de que deseas entregar tu examen Flyers? No podrás modificar tus respuestas después.');
    if (!confirmSubmit) return;

    clearInterval(autoSaveTimer);

    try {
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
        isSubmitted = true;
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
    saveStatus.textContent = '🔒 Examen Entregado';
    saveStatus.style.color = 'var(--success)';
    
    document.getElementById('submitBtnTop').disabled = true;
    document.getElementById('submitBtnBottom').disabled = true;
    const saveHeaderBtn = document.getElementById('saveProgressBtnHeader');
    const saveStickyBtn = document.getElementById('saveProgressBtnSticky');

    if (saveHeaderBtn) saveHeaderBtn.style.display = 'none';
    if (saveStickyBtn) saveStickyBtn.style.display = 'none';

    document.getElementById('submitBtnTop').textContent = '🔒 Examen Finalizado';
    document.getElementById('submitBtnBottom').textContent = '🔒 Examen Finalizado';

    if (submission) {
      const score = submission.autoScore !== undefined ? submission.autoScore : 0;
      const maxScore = submission.maxAutoScore || 71;
      const pct = Math.round((score / maxScore) * 100);

      document.getElementById('scoreDisplay').textContent = `${score} / ${maxScore}`;
      document.getElementById('percentageDisplay').textContent = `${pct}% de aciertos`;
      resultsModal.classList.add('active');
    }
  }

  // Guardar progreso manual listeners
  const saveHeaderBtn = document.getElementById('saveProgressBtnHeader');
  const saveStickyBtn = document.getElementById('saveProgressBtnSticky');

  if (saveHeaderBtn) {
    saveHeaderBtn.addEventListener('click', () => saveProgressSilent(true));
  }
  if (saveStickyBtn) {
    saveStickyBtn.addEventListener('click', () => saveProgressSilent(true));
  }

  document.getElementById('submitBtnTop').addEventListener('click', submitExam);
  document.getElementById('submitBtnBottom').addEventListener('click', submitExam);

  modalCloseBtn.addEventListener('click', () => {
    imageModal.classList.remove('active');
  });

  document.getElementById('finishExamBtn').addEventListener('click', () => {
    localStorage.removeItem('flyers_student');
    window.location.href = '/';
  });

  checkSession();
});
