const express = require('express');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

// Inicializar motor DB
require('./config/db');

const webRoutes = require('./routes/webRoutes');
const apiRoutes = require('./routes/apiRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Archivos estáticos
app.use(express.static(path.join(__dirname, 'public')));

// Rutas
app.use('/', webRoutes);
app.use('/api', apiRoutes);

// 404
app.use((req, res) => {
  res.status(404).send(`
    <div style="font-family: sans-serif; text-align: center; margin-top: 50px; color: #1e293b;">
      <h1>404 - Página no encontrada</h1>
      <p>La ruta requerida no existe en el examen Cambridge Flyers A2.</p>
      <a href="/" style="color: #0d9488; font-weight: bold;">Volver al Inicio</a>
    </div>
  `);
});

// Manejo global de errores
app.use((err, req, res, next) => {
  console.error('❌ Error en el servidor Flyers:', err);
  res.status(500).json({ success: false, message: 'Error interno en el servidor.' });
});

const server = app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🚀 Servidor Cambridge Flyers (A2) corriendo en: http://localhost:${PORT}`);
  console.log(`🏫 Examen interactivo para 5to Grado (Reading & Writing).`);
  console.log(`🔑 PIN de Panel de Administración: "${process.env.ADMIN_PIN || 'flyers2026'}"`);
  console.log(`====================================================`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    const ALT_PORT = 3002;
    console.log(`⚠️ Puerto ${PORT} ocupado. Usando puerto alternativo ${ALT_PORT}...`);
    app.listen(ALT_PORT, () => {
      console.log(`====================================================`);
      console.log(`🚀 Servidor Cambridge Flyers (A2) corriendo en: http://localhost:${ALT_PORT}`);
      console.log(`====================================================`);
    });
  } else {
    console.error('❌ Error de servidor:', err);
  }
});

module.exports = app;

