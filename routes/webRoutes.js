const express = require('express');
const router = express.Router();
const path = require('path');

// Home / Student Login
router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/index.html'));
});

// Exam Page (Reading & Writing)
router.get('/exam', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/exam.html'));
});

// Listening Page
router.get('/listening', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/listening.html'));
});

// Admin Dashboard
router.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/admin.html'));
});

module.exports = router;
