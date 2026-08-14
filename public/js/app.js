document.addEventListener('DOMContentLoaded', () => {
  const studentSelect = document.getElementById('studentSelect');
  const passwordInput = document.getElementById('passwordInput');
  const loginForm = document.getElementById('loginForm');
  const loginAlert = document.getElementById('loginAlert');
  const loginBtn = document.getElementById('loginBtn');

  // Cargar lista de estudiantes de 5to Grado desde el servidor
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

  // Auto-completar la contraseña al seleccionar de la lista
  studentSelect.addEventListener('change', () => {
    const val = studentSelect.value;
    if (val) {
      passwordInput.value = val;
    } else {
      passwordInput.value = '';
    }
  });

  function showAlert(msg, type = 'danger') {
    loginAlert.style.display = 'block';
    loginAlert.style.background = type === 'danger' ? 'var(--danger-light)' : 'var(--success-light)';
    loginAlert.style.color = type === 'danger' ? 'var(--danger)' : 'var(--success)';
    loginAlert.textContent = msg;
  }

  // Manejar Login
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
        // Guardar sesión en localStorage
        localStorage.setItem('flyers_student', JSON.stringify(data.student));
        window.location.href = '/exam';
      } else {
        showAlert(data.message || 'Contraseña incorrecta.', 'danger');
        loginBtn.disabled = false;
        loginBtn.innerHTML = '<span>Iniciar Examen Flyers</span> <span>➔</span>';
      }
    } catch (err) {
      console.error('Error en login:', err);
      showAlert('Error de red al intentar iniciar sesión.', 'danger');
      loginBtn.disabled = false;
      loginBtn.innerHTML = '<span>Iniciar Examen Flyers</span> <span>➔</span>';
    }
  });

  loadStudents();
});
