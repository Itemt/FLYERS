document.addEventListener('DOMContentLoaded', () => {
  const studentSelect   = document.getElementById('studentSelect');
  const passwordInput   = document.getElementById('passwordInput');
  const loginForm       = document.getElementById('loginForm');
  const loginAlert      = document.getElementById('loginAlert');
  const loginBtn        = document.getElementById('loginBtn');
  const loginSection    = document.getElementById('loginSection');
  const sectionSelector = document.getElementById('sectionSelector');
  const welcomeAvatar   = document.getElementById('welcomeAvatar');
  const welcomeName     = document.getElementById('welcomeName');
  const welcomeGrade    = document.getElementById('welcomeGrade');

  // Cargar lista de estudiantes
  async function loadStudents() {
    try {
      const res = await fetch('/api/students/list');
      const data = await res.json();
      if (data.success && Array.isArray(data.students)) {
        studentSelect.innerHTML = '<option value="">-- Buscar mi nombre en la lista --</option>';
        const groupEl = document.createElement('optgroup');
        groupEl.label = '─── GRADO 5TO ───';
        data.students.forEach(s => {
          const opt = document.createElement('option');
          opt.value = s.username;
          opt.textContent = `${s.lastName} ${s.firstName}`;
          groupEl.appendChild(opt);
        });
        studentSelect.appendChild(groupEl);
      } else {
        showAlert('No se pudieron cargar los estudiantes.', 'danger');
      }
    } catch (err) {
      console.error('Error cargando estudiantes:', err);
      showAlert('Error de conexión con el servidor.', 'danger');
    }
  }

  // Auto-completar contraseña al seleccionar nombre
  studentSelect.addEventListener('change', () => {
    const val = studentSelect.value;
    passwordInput.value = val ? val : '';
  });

  function showAlert(msg, type = 'danger') {
    if (!loginAlert) return;
    loginAlert.style.display = 'block';
    loginAlert.style.background = type === 'danger' ? 'var(--danger-light)' : 'var(--success-light)';
    loginAlert.style.color = type === 'danger' ? 'var(--danger)' : 'var(--success)';
    loginAlert.textContent = msg;
  }

  // Mostrar selector si ya hay sesión
  function checkExistingSession() {
    const raw = localStorage.getItem('flyers_student');
    if (raw) {
      try {
        const student = JSON.parse(raw);
        showSectionSelector(student);
      } catch (e) {
        localStorage.removeItem('flyers_student');
      }
    }
  }

  function showSectionSelector(student) {
    if (loginSection) loginSection.style.display = 'none';
    if (sectionSelector) sectionSelector.style.display = 'block';
    if (welcomeAvatar) welcomeAvatar.textContent = student.firstName.charAt(0).toUpperCase();
    if (welcomeName) welcomeName.textContent = `¡Hola, ${student.firstName}!`;
    if (welcomeGrade) welcomeGrade.textContent = `${student.grade} • Examen ${student.assignedExamId}`;
  }

  // Manejar Login
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = studentSelect.value;
      const password = passwordInput.value.trim();

      if (!username) {
        showAlert('Por favor selecciona tu nombre de la lista.', 'danger');
        return;
      }

      loginBtn.disabled = true;
      loginBtn.innerHTML = '<span>Verificando...</span>';

      try {
        const res = await fetch('/api/students/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });
        const data = await res.json();

        if (data.success && data.student) {
          localStorage.setItem('flyers_student', JSON.stringify(data.student));
          showSectionSelector(data.student);
        } else {
          showAlert(data.message || 'Contraseña incorrecta.', 'danger');
          loginBtn.disabled = false;
          loginBtn.innerHTML = '<span>Ingresar al Examen</span> <span>➔</span>';
        }
      } catch (err) {
        console.error('Error en login:', err);
        showAlert('Error de red al intentar iniciar sesión.', 'danger');
        loginBtn.disabled = false;
        loginBtn.innerHTML = '<span>Ingresar al Examen</span> <span>➔</span>';
      }
    });
  }

  // Botones de navegación de sección
  const goToRW   = document.getElementById('goToReadingWriting');
  const goToLS   = document.getElementById('goToListening');
  const logoutBtn = document.getElementById('logoutBtn');

  if (goToRW) goToRW.addEventListener('click', () => { window.location.href = '/exam'; });
  if (goToLS) goToLS.addEventListener('click', () => { window.location.href = '/listening'; });

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('flyers_student');
      if (loginSection) loginSection.style.display = 'block';
      if (sectionSelector) sectionSelector.style.display = 'none';
      loginBtn.disabled = false;
      loginBtn.innerHTML = '<span>Ingresar al Examen</span> <span>➔</span>';
    });
  }

  loadStudents();
  checkExistingSession();
});
