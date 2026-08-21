document.addEventListener('DOMContentLoaded', () => {
  let currentStudent = null;
  let currentExam = null;
  let userAnswers = {};
  let currentPart = 1;
  let autoSaveTimer = null;
  let isSubmitted = false;
  let totalListeningParts = 5;

  // DOM refs
  const saveStatus       = document.getElementById('saveStatus');
  const userName         = document.getElementById('userName');
  const userGrade        = document.getElementById('userGrade');
  const userAvatar       = document.getElementById('userAvatar');
  const examTitle        = document.getElementById('examTitle');
  const autosaveBar      = document.getElementById('autosave-bar');
  const autosaveTime     = document.getElementById('autosave-time');
  const toastMsg         = document.getElementById('toast-msg');
  const listeningContent = document.getElementById('listeningContent');
  const listeningPartsNav= document.getElementById('listeningPartsNav');
  const partIndicator    = document.getElementById('partIndicator');
  const prevPartBtn      = document.getElementById('prevPartBtn');
  const nextPartBtn      = document.getElementById('nextPartBtn');
  const resultsModal     = document.getElementById('resultsModal');

  // Audio player refs
  const audioEl          = document.getElementById('audioElement');
  const btnPlayPause     = document.getElementById('btnPlayPause');
  const btnRewind        = document.getElementById('btnRewind');
  const btnForward       = document.getElementById('btnForward');
  const audioSeekBar     = document.getElementById('audioSeekBar');
  const audioCurrentTime = document.getElementById('audioCurrentTime');
  const audioDuration    = document.getElementById('audioDuration');
  const waveform         = document.getElementById('waveform');
  const audioPartLabel   = document.getElementById('audioPartLabel');
  const audioPartTitle   = document.getElementById('audioPartTitle');
  const audioPartSubtitle= document.getElementById('audioPartSubtitle');

  // ── Toast ──
  function showToast(msg, bg = '#5b21b6') {
    if (!toastMsg) return;
    toastMsg.textContent = msg;
    toastMsg.style.background = bg;
    toastMsg.style.display = 'block';
    setTimeout(() => { toastMsg.style.display = 'none'; }, 3000);
  }

  // ── Format time mm:ss ──
  function fmtTime(sec) {
    if (isNaN(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2,'0')}`;
  }

  // ── Audio Player Controls ──
  function setupAudioPlayer() {
    btnPlayPause.addEventListener('click', () => {
      if (audioEl.paused) {
        audioEl.play();
        btnPlayPause.textContent = '⏸';
        waveform.classList.remove('paused');
      } else {
        audioEl.pause();
        btnPlayPause.textContent = '▶';
        waveform.classList.add('paused');
      }
    });

    btnRewind.addEventListener('click', () => {
      audioEl.currentTime = Math.max(0, audioEl.currentTime - 10);
    });

    btnForward.addEventListener('click', () => {
      audioEl.currentTime = Math.min(audioEl.duration || 0, audioEl.currentTime + 10);
    });

    audioEl.addEventListener('timeupdate', () => {
      if (!audioEl.duration) return;
      const pct = (audioEl.currentTime / audioEl.duration) * 100;
      audioSeekBar.value = pct;
      audioCurrentTime.textContent = fmtTime(audioEl.currentTime);
    });

    audioEl.addEventListener('loadedmetadata', () => {
      audioDuration.textContent = fmtTime(audioEl.duration);
      audioSeekBar.value = 0;
      audioCurrentTime.textContent = '0:00';
    });

    audioEl.addEventListener('ended', () => {
      btnPlayPause.textContent = '▶';
      waveform.classList.add('paused');
      audioSeekBar.value = 0;
    });

    audioSeekBar.addEventListener('input', () => {
      if (!audioEl.duration) return;
      audioEl.currentTime = (audioSeekBar.value / 100) * audioEl.duration;
    });
  }

  function loadAudioForPart(partData) {
    // Pause current
    audioEl.pause();
    btnPlayPause.textContent = '▶';
    waveform.classList.add('paused');
    audioSeekBar.value = 0;
    audioCurrentTime.textContent = '0:00';
    audioDuration.textContent = '0:00';

    if (partData && partData.audioFile) {
      audioEl.src = partData.audioFile;
      audioEl.load();
      audioPartLabel.textContent = `Part ${currentPart}`;
      audioPartTitle.textContent = partData.audioTitle || 'Listen and answer';
      audioPartSubtitle.textContent = partData.audioSubtitle || 'Escucha el audio y responde las preguntas';
    } else {
      audioEl.src = '';
      audioPartLabel.textContent = `Part ${currentPart}`;
      audioPartTitle.textContent = 'Audio no disponible aún';
      audioPartSubtitle.textContent = 'El audio para esta parte se añadirá próximamente';
    }
  }

  // ── Session check ──
  function checkSession() {
    const raw = localStorage.getItem('flyers_student');
    if (!raw) { window.location.href = '/'; return; }
    currentStudent = JSON.parse(raw);
    userName.textContent = currentStudent.fullName;
    userGrade.textContent = `${currentStudent.grade} • Examen ${currentStudent.assignedExamId}`;
    userAvatar.textContent = currentStudent.firstName.charAt(0).toUpperCase();
    initListening();
  }

  // ── Init Listening ──
  async function initListening() {
    try {
      const resExam = await fetch(`/api/exams/${currentStudent.assignedExamId}`);
      const dataExam = await resExam.json();
      if (!dataExam.success || !dataExam.exam) {
        alert('No se pudo cargar el examen.');
        window.location.href = '/';
        return;
      }
      currentExam = dataExam.exam;
      examTitle.textContent = `${currentExam.title} (Listening)`;

      if (!currentExam.listening) {
        listeningContent.innerHTML = `
          <div class="listening-card" style="text-align:center;padding:3rem">
            <span style="font-size:3rem">🎧</span>
            <h3 style="margin-top:1rem;color:#5b21b6">Sección de Listening</h3>
            <p style="color:var(--text-muted);margin-top:0.5rem">La sección de Listening para este examen se está preparando.</p>
          </div>`;
        return;
      }

      // Load listening progress (key: listening_{username}_{examId})
      const resProg = await fetch(`/api/progress/listening/${currentStudent.username}/${currentStudent.assignedExamId}`);
      const dataProg = await resProg.json();

      if (dataProg.status === 'submitted') {
        isSubmitted = true;
        userAnswers = dataProg.answers || {};
        showSubmittedState(dataProg);
      } else {
        userAnswers = dataProg.answers || {};
        startAutoSave();
      }

      totalListeningParts = Object.keys(currentExam.listening).length;
      buildPartsTabs();
      setupAudioPlayer();
      switchPart(1);

    } catch (err) {
      console.error('Error init listening:', err);
      alert('Error de conexión al cargar el listening.');
    }
  }

  // ── Build tabs ──
  function buildPartsTabs() {
    listeningPartsNav.innerHTML = '';
    const listening = currentExam.listening;
    Object.keys(listening).forEach((key, idx) => {
      const partNum = idx + 1;
      const partData = listening[key];
      const btn = document.createElement('button');
      btn.className = 'listening-tab-btn' + (partNum === currentPart ? ' active' : '');
      btn.textContent = `Part ${partNum} (${partData.questionCount || '?'} Qs)`;
      btn.addEventListener('click', () => switchPart(partNum));
      listeningPartsNav.appendChild(btn);
    });
  }

  function updateTabsActive() {
    document.querySelectorAll('.listening-tab-btn').forEach((btn, idx) => {
      btn.classList.toggle('active', idx + 1 === currentPart);
    });
  }

  // ── Switch Part ──
  function switchPart(partNum) {
    currentPart = partNum;
    updateTabsActive();
    if (partIndicator) partIndicator.textContent = `Parte ${currentPart} de ${totalListeningParts}`;
    if (prevPartBtn) prevPartBtn.disabled = currentPart === 1;
    if (nextPartBtn) nextPartBtn.disabled = currentPart === totalListeningParts;

    const partKeys = Object.keys(currentExam.listening);
    const partKey = partKeys[currentPart - 1];
    const partData = currentExam.listening[partKey];

    loadAudioForPart(partData);
    renderListeningPart(partKey, partData);
    window.scrollTo({ top: 120, behavior: 'smooth' });
  }

  prevPartBtn && prevPartBtn.addEventListener('click', () => {
    if (currentPart > 1) switchPart(currentPart - 1);
  });
  nextPartBtn && nextPartBtn.addEventListener('click', () => {
    if (currentPart < totalListeningParts) switchPart(currentPart + 1);
  });

  // ── Render Part by type ──
  function renderListeningPart(key, partData) {
    if (!partData) {
      listeningContent.innerHTML = '<div class="listening-card"><p>Parte no encontrada.</p></div>';
      return;
    }
    switch (partData.type) {
      case 'match_lines':   renderMatchLines(key, partData); break;
      case 'write_info':    renderWriteInfo(key, partData); break;
      case 'multiple_choice': renderMultipleChoice(key, partData); break;
      case 'color_draw':    renderColorDraw(key, partData); break;
      default:
        listeningContent.innerHTML = `<div class="listening-card"><p style="color:var(--text-muted)">Tipo de parte no configurado aún.</p></div>`;
    }
  }

  // ── TYPE: match_lines (Part 1 style) ──
  function renderMatchLines(key, partData) {
    const namesPills = (partData.names || []).map(n => `
      <span style="display:inline-block;padding:0.4rem 0.85rem;background:#ede9fe;color:#5b21b6;border-radius:20px;font-weight:800;font-size:0.9rem;border:1.5px solid #c4b5fd">${n}</span>
    `).join('');

    let questionsHtml = (partData.questions || []).map((q, idx) => {
      const qid = `${key}_q${idx+1}`;
      const currentVal = userAnswers[qid] || '';
      return `
        <div class="match-name-row" id="row_${qid}" style="display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:0.85rem 1.25rem;background:#f8fafc;border-radius:12px;border:1.5px solid #e2e8f0;margin-bottom:0.6rem">
          <div style="font-weight:700;font-size:0.95rem;color:#1e293b;flex:1"><span style="color:#7c3aed;font-weight:800;margin-right:0.5rem">${idx+1}.</span>${q.activity}</div>
          <select class="match-select listening-answer" data-qid="${qid}" ${isSubmitted ? 'disabled' : ''} style="width:200px;margin-top:0;padding:0.5rem 0.85rem;border-radius:8px;border:2px solid #e2e8f0;font-weight:700;color:#5b21b6">
            <option value="">— Selecciona —</option>
            ${(partData.names || []).map(n => `<option value="${n}" ${currentVal === n ? 'selected' : ''}>${n}</option>`).join('')}
          </select>
        </div>`;
    }).join('');

    listeningContent.innerHTML = `
      <div class="listening-card">
        <div class="listening-part-badge">Listening Part ${currentPart}</div>
        <div class="listening-part-title">${partData.title || 'Listen and draw lines'}</div>
        <div class="listening-instructions">🎧 ${partData.instructions || 'Listen and match each person with an activity.'}</div>

        ${partData.image ? `
          <div class="zoomable-image-wrapper">
            <button type="button" class="zoom-hint-btn" onclick="window.openListeningZoom('${partData.image}')">🔍 Click para Ampliar Imagen Completa</button>
            <img src="${partData.image}" alt="Reference Image" class="zoomable-img" onclick="window.openListeningZoom('${partData.image}')" title="Click para ver en pantalla completa">
          </div>
        ` : ''}

        <div style="background:#f5f3ff;border-radius:14px;padding:1rem 1.25rem;margin-bottom:1.5rem">
          <div style="font-weight:800;color:#5b21b6;margin-bottom:0.6rem;font-size:0.85rem;text-transform:uppercase;letter-spacing:0.05em">👥 Personas disponibles:</div>
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem">${namesPills}</div>
        </div>

        <div style="margin-top:1.5rem">
          <p style="font-weight:800;color:#5b21b6;margin-bottom:0.75rem;font-size:1rem">🔗 Selecciona la persona correspondiente a cada descripción:</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(320px, 1fr));gap:0.75rem">${questionsHtml}</div>
        </div>
      </div>`;

    bindListeningInputs();
  }

  // ── TYPE: write_info (Part 2 style) ──
  function renderWriteInfo(key, partData) {
    let questionsHtml = (partData.questions || []).map((q, idx) => {
      const qid = `${key}_q${idx+1}`;
      const currentVal = userAnswers[qid] || '';
      return `
        <div class="listen-question-row">
          <div class="listen-q-num">${idx + 1}</div>
          <div class="listen-q-text">${q.text}</div>
          <input type="text" class="listen-q-input listening-answer" data-qid="${qid}" value="${currentVal}" placeholder="${q.placeholder || 'Escribe aquí'}" ${isSubmitted ? 'disabled' : ''}>
        </div>`;
    }).join('');

    const examplesHtml = (partData.examples || []).map(ex => `
      <div style="padding:0.6rem 1rem;background:white;border-radius:8px;border-left:3px solid #7c3aed;margin-bottom:0.4rem;font-size:0.95rem">
        <span style="color:var(--text-muted)">${ex.text}</span> ➔ <strong style="color:#5b21b6">${ex.answer}</strong>
      </div>`).join('');

    listeningContent.innerHTML = `
      <div class="listening-card">
        <div class="listening-part-badge">Listening Part ${currentPart}</div>
        <div class="listening-part-title">${partData.title || 'Listen and write'}</div>
        <div class="listening-instructions">🎧 ${partData.instructions || 'Read the questions. Listen and write a name or a number.'}</div>

        ${partData.image ? `
          <div class="zoomable-image-wrapper">
            <button type="button" class="zoom-hint-btn" onclick="window.openListeningZoom('${partData.image}')">🔍 Click para Ampliar Imagen Completa</button>
            <img src="${partData.image}" alt="Reference Context Image" class="zoomable-img" onclick="window.openListeningZoom('${partData.image}')" title="Click para ver en pantalla completa">
          </div>
        ` : ''}

        ${examplesHtml ? `
          <div style="background:#f5f3ff;border-radius:12px;padding:1rem 1.25rem;margin-bottom:1.5rem">
            <strong style="color:#5b21b6;font-size:0.85rem">EJEMPLOS:</strong>
            <div style="margin-top:0.5rem">${examplesHtml}</div>
          </div>` : ''}

        <div>${questionsHtml}</div>
      </div>`;

    bindListeningInputs();
  }

  // ── TYPE: multiple_choice ──
  function renderMultipleChoice(key, partData) {
    let imagesHtml = '';
    if (partData.images && Array.isArray(partData.images)) {
      imagesHtml = `
        <div style="display:flex;flex-direction:column;gap:1.5rem;margin-bottom:1.75rem">
          ${partData.images.map((img, i) => `
            <div class="zoomable-image-wrapper">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;flex-wrap:wrap;gap:0.5rem">
                <span style="display:inline-block;font-size:0.8rem;font-weight:800;color:#7c3aed;text-transform:uppercase;background:#ede9fe;padding:0.25rem 0.75rem;border-radius:8px">Página ${i+1}</span>
                <button type="button" class="zoom-hint-btn" style="margin-bottom:0" onclick="window.openListeningZoom('${img}')">🔍 Ampliar Página ${i+1}</button>
              </div>
              <img src="${img}" alt="Reference Page ${i+1}" class="zoomable-img" onclick="window.openListeningZoom('${img}')" title="Click para ver en pantalla completa">
            </div>
          `).join('')}
        </div>`;
    } else if (partData.image) {
      imagesHtml = `
        <div class="zoomable-image-wrapper">
          <button type="button" class="zoom-hint-btn" onclick="window.openListeningZoom('${partData.image}')">🔍 Click para Ampliar Imagen Completa</button>
          <img src="${partData.image}" alt="Reference" class="zoomable-img" onclick="window.openListeningZoom('${partData.image}')" title="Click para ver en pantalla completa">
        </div>`;
    }

    let exampleHtml = '';
    if (partData.example) {
      exampleHtml = `
        <div style="background:#f5f3ff;border-radius:12px;padding:1rem 1.25rem;margin-bottom:1.5rem;border-left:4px solid #7c3aed">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.5rem">
            <span style="font-weight:800;color:#5b21b6;font-size:0.85rem">EJEMPLO:</span>
            <span style="background:#7c3aed;color:white;padding:0.25rem 0.75rem;border-radius:6px;font-weight:800;font-size:0.85rem">Respuesta: ${partData.example.answer} ${partData.example.description ? `(${partData.example.description})` : ''}</span>
          </div>
          <div style="margin-top:0.4rem;font-weight:600;color:#334155;font-size:0.95rem">${partData.example.text}</div>
        </div>`;
    }

    let questionsHtml = (partData.questions || []).map((q, idx) => {
      const qid = `${key}_q${idx+1}`;
      const currentVal = userAnswers[qid] || '';
      const isLetterOnly = (q.options || []).every(opt => opt.length <= 3);

      const optionsHtml = (q.options || []).map(opt => `
        <label class="choice-label" style="display:inline-flex;align-items:center;justify-content:center;gap:0.5rem;min-width:${isLetterOnly ? '80px' : 'auto'};padding:0.75rem 1.25rem;background:${currentVal === opt ? '#ede9fe' : '#f8fafc'};border:2px solid ${currentVal === opt ? '#7c3aed' : '#e2e8f0'};border-radius:10px;cursor:pointer;transition:all 0.15s;font-weight:700;color:${currentVal === opt ? '#5b21b6' : '#1e293b'}">
          <input type="radio" name="${qid}" class="listening-answer" data-qid="${qid}" value="${opt}" ${currentVal === opt ? 'checked' : ''} ${isSubmitted ? 'disabled' : ''} style="accent-color:#7c3aed">
          <span>${opt}</span>
        </label>`).join('');

      return `
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:1.25rem;margin-bottom:1.25rem;box-shadow:0 2px 6px rgba(0,0,0,0.03)">
          <div style="display:flex;align-items:flex-start;gap:0.75rem;margin-bottom:0.75rem">
            <span style="background:#7c3aed;color:white;border-radius:50%;width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;font-size:0.85rem;font-weight:800;flex-shrink:0">${idx+1}</span>
            <span style="font-weight:700;color:#1e293b;font-size:1rem;line-height:1.4">${q.text}</span>
          </div>
          ${q.image ? `<img src="${q.image}" alt="Question image" style="max-width:300px;border-radius:10px;margin-bottom:0.75rem;box-shadow:0 2px 10px rgba(0,0,0,0.1)">` : ''}
          <div style="display:flex;gap:0.75rem;flex-wrap:wrap;margin-left:2.5rem">${optionsHtml}</div>
        </div>`;
    }).join('');

    listeningContent.innerHTML = `
      <div class="listening-card">
        <div class="listening-part-badge">Listening Part ${currentPart}</div>
        <div class="listening-part-title">${partData.title || 'Listen and choose'}</div>
        <div class="listening-instructions">🎧 ${partData.instructions || 'Listen and tick (✓) the correct box.'}</div>
        ${exampleHtml}
        ${imagesHtml}
        <div>${questionsHtml}</div>
      </div>`;

    bindListeningInputs();
  }

  // ── TYPE: color_draw ──
  function renderColorDraw(key, partData) {
    let questionsHtml = (partData.questions || []).map((q, idx) => {
      const qid = `${key}_q${idx+1}`;
      const currentVal = userAnswers[qid] || '';
      return `
        <div class="listen-question-row">
          <div class="listen-q-num">${idx+1}</div>
          <div class="listen-q-text">${q.text}</div>
          <input type="text" class="listen-q-input listening-answer" data-qid="${qid}" value="${currentVal}" placeholder="${q.placeholder || 'Color o acción'}" ${isSubmitted ? 'disabled' : ''}>
        </div>`;
    }).join('');

    listeningContent.innerHTML = `
      <div class="listening-card">
        <div class="listening-part-badge">Listening Part ${currentPart}</div>
        <div class="listening-part-title">${partData.title || 'Listen and colour / draw'}</div>
        <div class="listening-instructions">🎧 ${partData.instructions || 'Listen and colour the picture.'}</div>
        ${partData.image ? `<img src="${partData.image}" alt="Coloring image" style="width:100%;max-height:350px;object-fit:contain;border-radius:14px;margin-bottom:1.5rem;box-shadow:0 4px 16px rgba(0,0,0,0.12)">` : ''}
        <div>${questionsHtml}</div>
      </div>`;

    bindListeningInputs();
  }

  // ── Bind listening inputs ──
  function bindListeningInputs() {
    document.querySelectorAll('.listening-answer').forEach(input => {
      const type = input.tagName.toLowerCase();
      const evt = (type === 'select' || input.type === 'radio') ? 'change' : 'input';
      input.addEventListener(evt, () => {
        if (isSubmitted) return;
        const qid = input.getAttribute('data-qid');
        userAnswers[qid] = input.value.trim();

        if (input.type === 'radio') {
          const groupName = input.name;
          document.querySelectorAll(`input[name="${groupName}"]`).forEach(r => {
            const label = r.closest('label');
            if (label) {
              if (r.checked) {
                label.style.background = '#ede9fe';
                label.style.borderColor = '#7c3aed';
                label.style.color = '#5b21b6';
              } else {
                label.style.background = '#f8fafc';
                label.style.borderColor = '#e2e8f0';
                label.style.color = '#1e293b';
              }
            }
          });
        }

        saveProgressSilent(false);
      });
    });
  }

  // ── Autosave ──
  function startAutoSave() {
    autoSaveTimer = setInterval(() => saveProgressSilent(false), 12000);
  }

  async function saveProgressSilent(isManual = false) {
    if (isSubmitted || !currentStudent) return;
    try {
      saveStatus.textContent = '🔄 Guardando...';
      const res = await fetch('/api/progress/listening/save', {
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
        if (isManual) showToast('✅ Progreso guardado manualmente.');
      } else {
        saveStatus.textContent = '⚠️ Error al guardar';
        if (isManual) showToast('⚠️ Error al guardar progreso', '#ef4444');
      }
    } catch (e) {
      saveStatus.textContent = '⚠️ Sin conexión';
      if (isManual) showToast('⚠️ Sin conexión con el servidor', '#ef4444');
    }
  }

  // ── Submit Listening ──
  async function submitListening() {
    if (isSubmitted) return;
    const confirm_ = confirm('¿Estás seguro de que deseas entregar la sección de Listening? No podrás modificar tus respuestas después.');
    if (!confirm_) return;
    clearInterval(autoSaveTimer);
    audioEl.pause();
    try {
      const res = await fetch('/api/submit/listening', {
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
        showSubmittedState({ autoScore: data.result.score, maxAutoScore: data.result.maxScore });
      } else {
        alert(data.message || 'Error entregando el listening.');
      }
    } catch (err) {
      console.error('Error al entregar listening:', err);
      alert('Error de red al entregar el listening.');
    }
  }

  function showSubmittedState(submission) {
    saveStatus.textContent = '🔒 Entregado';
    saveStatus.style.color = '#5b21b6';
    const topBtn = document.getElementById('submitBtnTop');
    const btmBtn = document.getElementById('submitBtnBottom');
    if (topBtn) { topBtn.disabled = true; topBtn.textContent = '🔒 Listening Finalizado'; }
    if (btmBtn) { btmBtn.disabled = true; btmBtn.textContent = '🔒 Listening Finalizado'; }
    const saveH = document.getElementById('saveProgressBtnHeader');
    const saveS = document.getElementById('saveProgressBtnSticky');
    if (saveH) saveH.style.display = 'none';
    if (saveS) saveS.style.display = 'none';

    if (submission) {
      const score = submission.autoScore !== undefined ? submission.autoScore : 0;
      const totalExamQuestions = currentExam && currentExam.listening ?
        Object.values(currentExam.listening).reduce((sum, p) => sum + (p.questions ? p.questions.length : 0), 0) : 45;
      const maxScore = submission.maxAutoScore || totalExamQuestions || 45;
      const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
      const scoreDisp = document.getElementById('scoreDisplay');
      const pctDisp = document.getElementById('percentageDisplay');
      if (scoreDisp) scoreDisp.textContent = `${score} / ${maxScore}`;
      if (pctDisp) pctDisp.textContent = `${pct}% de aciertos`;
      if (resultsModal) resultsModal.classList.add('active');
    }
  }

  // ── Image Zoom Modal ──
  const imageModal = document.getElementById('imageModal');
  const modalImg = document.getElementById('modalImg');
  const modalCloseBtn = document.getElementById('modalCloseBtn');

  window.openListeningZoom = function(src) {
    if (imageModal && modalImg) {
      modalImg.src = src;
      imageModal.classList.add('active');
    }
  };

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', () => {
      if (imageModal) imageModal.classList.remove('active');
    });
  }

  if (imageModal) {
    imageModal.addEventListener('click', (e) => {
      if (e.target === imageModal || e.target === modalCloseBtn) {
        imageModal.classList.remove('active');
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && imageModal) {
      imageModal.classList.remove('active');
    }
  });

  // ── Button listeners ──
  const saveHeaderBtn = document.getElementById('saveProgressBtnHeader');
  const saveStickyBtn = document.getElementById('saveProgressBtnSticky');
  if (saveHeaderBtn) saveHeaderBtn.addEventListener('click', () => saveProgressSilent(true));
  if (saveStickyBtn) saveStickyBtn.addEventListener('click', () => saveProgressSilent(true));

  document.getElementById('submitBtnTop').addEventListener('click', submitListening);
  document.getElementById('submitBtnBottom').addEventListener('click', submitListening);

  document.getElementById('finishExamBtn').addEventListener('click', () => {
    localStorage.removeItem('flyers_student');
    window.location.href = '/';
  });

  checkSession();
});
