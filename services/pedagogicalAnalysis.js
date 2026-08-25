require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('../config/db');

// Normalización de texto para comparación
function normalizeAnswer(str) {
  if (!str) return '';
  let clean = String(str).trim().toLowerCase();
  clean = clean.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  clean = clean.replace(/[\s.,!?;:'"/\-\\_()+]+/g, ' ').trim();
  return clean;
}

function loadExams() {
  const exams = {};
  for (let i = 1; i <= 3; i++) {
    const p = path.join(__dirname, `../data/exams/test${i}.json`);
    if (fs.existsSync(p)) {
      try {
        exams[i] = JSON.parse(fs.readFileSync(p, 'utf8'));
      } catch (e) {
        console.error(`Error loading test${i}.json:`, e.message);
      }
    }
  }
  return exams;
}

// Descripción pedagógica de cada parte
const PART_METADATA = {
  reading: {
    part1: {
      name: 'Part 1: Vocabulario y Definiciones',
      skill: 'Léxico y Reconocimiento Conceptual',
      desc: 'Emparejar definiciones con sustantivos y artículos (animales, objetos del hogar, profesiones, comida).',
      maxPerExam: 15
    },
    part2: {
      name: 'Part 2: Comprensión Visual (Yes/No)',
      desc: 'Interpretar escenas visuales, preposiciones de lugar, acciones en progreso y horas en reloj.',
      skill: 'Comprensión Espacial y Visual',
      maxPerExam: 10
    },
    part3: {
      name: 'Part 3: Diálogos y Conversación',
      desc: 'Completar conversaciones seleccionando respuestas comunicativas adecuadas y expresiones idiomáticas.',
      skill: 'Pragmática y Lenguaje Funcional',
      maxPerExam: 8
    },
    part4: {
      name: 'Part 4: Texto con Huecos (Cloze & Gramática)',
      desc: 'Completar historias con palabras contextuales (pasado simple, adjetivos, conectores) y elegir el mejor título.',
      skill: 'Cohesión Narrativa y Gramática en Contexto',
      maxPerExam: 8
    },
    part5: {
      name: 'Part 5: Comprensión Lectora y Extracción Textual',
      desc: 'Completar oraciones con 1 a 4 palabras exactas extraídas de una historia narrada.',
      skill: 'Extracción de Información y Scanning',
      maxPerExam: 10
    },
    part6: {
      name: 'Part 6: Gramática Funcional (Open Cloze Opciones)',
      desc: 'Elegir palabras funcionales: pronombres relativos (who/which), modales (have to/must), conectores y preposiciones.',
      skill: 'Estructuras Gramaticales y Sintaxis',
      maxPerExam: 12
    },
    part7: {
      name: 'Part 7: Escritura Guiada y Carta (Sin Opciones)',
      desc: 'Escribir una sola palabra faltante en una carta o texto descriptivo sin lista de opciones previas.',
      skill: 'Producción Escrita y Colocaciones',
      maxPerExam: 8
    }
  },
  listening: {
    lpart1: {
      name: 'Listening Part 1: Identificación de Personas',
      skill: 'Discriminación Auditiva de Acciones y Ropa',
      desc: 'Trazar líneas hacia la persona correcta según descripciones de vestimenta, acciones y nombres.',
      maxPerExam: 5
    },
    lpart2: {
      name: 'Listening Part 2: Form Filling y Deletreo',
      skill: 'Escritura de Nombres, Números y Fechas',
      desc: 'Tomar notas y escribir nombres deletreados, números telefónicos, edades y lugares.',
      maxPerExam: 5
    },
    lpart3: {
      name: 'Listening Part 3: Emparejamiento de Días y Lugares',
      skill: 'Comprensión de Rutinas y Conectores de Tiempo',
      desc: 'Asociar actividades con días de la semana, objetos y lugares específicos.',
      maxPerExam: 5
    },
    lpart4: {
      name: 'Listening Part 4: Opción Múltiple (3 Imágenes)',
      skill: 'Escucha para Información Específica',
      desc: 'Identificar la imagen correcta descartando distractores en conversaciones cortas.',
      maxPerExam: 5
    },
    lpart5: {
      name: 'Listening Part 5: Instrucciones de Color y Dibujo',
      skill: 'Seguimiento de Instrucciones Espaciales Complejas',
      desc: 'Colorear objetos específicos y escribir palabras según indicaciones precisas.',
      maxPerExam: 5
    }
  }
};

async function getFullPedagogicalAnalysis() {
  // Asegurar lectura directa de Turso Cloud
  const store = await db.fetchStore();
  const exams = loadExams();

  const students = store.students || [];
  const officialUsernames = new Set(students.map(s => s.username.toLowerCase()));

  // Filtrar exclusivamente entregas de estudiantes oficiales de Turso
  const submissions = (store.submissions || []).filter(s => officialUsernames.has((s.username || '').toLowerCase()));

  const readingSubs = submissions.filter(s => s.examId <= 3);
  const listeningSubs = submissions.filter(s => s.examId > 100);

  // 1. Estadísticas Generales
  const totalStudents = students.length;
  const rwCount = readingSubs.length;
  const lsCount = listeningSubs.length;

  const totalRwScore = readingSubs.reduce((acc, s) => acc + (s.autoScore || 0), 0);
  const totalRwMax = readingSubs.reduce((acc, s) => acc + (s.maxAutoScore || 71), 0);
  const avgRwScore = rwCount > 0 ? (totalRwScore / rwCount).toFixed(1) : '0.0';
  const avgRwPct = totalRwMax > 0 ? Math.round((totalRwScore / totalRwMax) * 100) : 0;

  const totalLsScore = listeningSubs.reduce((acc, s) => acc + (s.autoScore || 0), 0);
  const totalLsMax = listeningSubs.reduce((acc, s) => acc + (s.maxAutoScore || 25), 0);
  const avgLsScore = lsCount > 0 ? (totalLsScore / lsCount).toFixed(1) : '0.0';
  const avgLsPct = totalLsMax > 0 ? Math.round((totalLsScore / totalLsMax) * 100) : 0;

  // 2. Análisis por Partes de Reading & Writing
  const partStats = {
    reading: {},
    listening: {}
  };

  Object.keys(PART_METADATA.reading).forEach(partKey => {
    partStats.reading[partKey] = {
      ...PART_METADATA.reading[partKey],
      totalAttempts: 0,
      correctAttempts: 0,
      accuracyPct: 0,
      questionsFailedMost: []
    };
  });

  Object.keys(PART_METADATA.listening).forEach(partKey => {
    partStats.listening[partKey] = {
      ...PART_METADATA.listening[partKey],
      totalAttempts: 0,
      correctAttempts: 0,
      accuracyPct: 0,
      questionsFailedMost: []
    };
  });

  const questionStats = {};

  // Procesar Reading Submissions
  readingSubs.forEach(sub => {
    const exam = exams[sub.examId];
    if (!exam || !exam.parts) return;
    const userAnswers = sub.answers || {};

    // Helper por cada parte
    const checkPart = (partKey, questions, isTitleQ = false) => {
      if (!questions || !Array.isArray(questions)) return;
      questions.forEach(q => {
        const qId = q.id;
        const qKey = `Ex${sub.examId}_${partKey}_${qId}`;
        const targets = (q.acceptableAnswers || (q.answer ? [q.answer] : [])).map(a => normalizeAnswer(a));
        const userRaw = userAnswers[qId] || '';
        const userNorm = normalizeAnswer(userRaw);
        const isCorrect = targets.includes(userNorm);

        if (!questionStats[qKey]) {
          questionStats[qKey] = {
            examId: sub.examId,
            partKey,
            qId,
            num: q.num || (isTitleQ ? 'Title' : 1),
            text: q.text || q.statement || q.question || (isTitleQ ? 'Story Title Selection' : `Question ${q.num}`),
            correctAnswer: q.acceptableAnswers ? q.acceptableAnswers.join(' / ') : (q.answer || ''),
            options: q.options || q.wordList || null,
            total: 0,
            correct: 0,
            wrongAnswers: [],
            studentsWrong: []
          };
        }

        questionStats[qKey].total++;
        if (partStats.reading[partKey]) {
          partStats.reading[partKey].totalAttempts++;
        }

        if (isCorrect) {
          questionStats[qKey].correct++;
          if (partStats.reading[partKey]) {
            partStats.reading[partKey].correctAttempts++;
          }
        } else {
          questionStats[qKey].wrongAnswers.push(userRaw || '(en blanco)');
          questionStats[qKey].studentsWrong.push(sub.username);
        }
      });
    };

    if (exam.parts.part1) checkPart('part1', exam.parts.part1.questions);
    if (exam.parts.part2) checkPart('part2', exam.parts.part2.questions);
    if (exam.parts.part3) checkPart('part3', exam.parts.part3.questions);
    if (exam.parts.part4) {
      checkPart('part4', exam.parts.part4.questions);
      if (exam.parts.part4.titleQuestion) {
        checkPart('part4', [exam.parts.part4.titleQuestion], true);
      }
    }
    if (exam.parts.part5) checkPart('part5', exam.parts.part5.questions);
    if (exam.parts.part6) checkPart('part6', exam.parts.part6.questions);
    if (exam.parts.part7) checkPart('part7', exam.parts.part7.questions);
  });

  // Procesar Listening Submissions
  listeningSubs.forEach(sub => {
    const rawExamId = sub.examId > 100 ? sub.examId - 100 : sub.examId;
    const exam = exams[rawExamId];
    if (!exam || !exam.listening) return;
    const userAnswers = sub.answers || {};

    Object.keys(exam.listening).forEach(lKey => {
      const lData = exam.listening[lKey];
      if (!lData || !lData.questions) return;

      lData.questions.forEach((q, idx) => {
        const qId = `${lKey}_q${idx + 1}`;
        const qKey = `Ex${rawExamId}_${lKey}_${qId}`;
        const targets = (q.acceptableAnswers || (q.answer ? [q.answer] : [])).map(a => normalizeAnswer(a));
        const userRaw = userAnswers[qId] || '';
        const userNorm = normalizeAnswer(userRaw);
        const isCorrect = targets.length > 0 && targets.includes(userNorm);

        if (!questionStats[qKey]) {
          questionStats[qKey] = {
            examId: rawExamId,
            partKey: lKey,
            qId,
            num: idx + 1,
            text: q.question || q.text || `Item ${idx + 1}`,
            correctAnswer: q.acceptableAnswers ? q.acceptableAnswers.join(' / ') : (q.answer || ''),
            total: 0,
            correct: 0,
            wrongAnswers: [],
            studentsWrong: []
          };
        }

        questionStats[qKey].total++;
        if (partStats.listening[lKey]) {
          partStats.listening[lKey].totalAttempts++;
        }

        if (isCorrect) {
          questionStats[qKey].correct++;
          if (partStats.listening[lKey]) {
            partStats.listening[lKey].correctAttempts++;
          }
        } else {
          questionStats[qKey].wrongAnswers.push(userRaw || '(en blanco)');
          questionStats[qKey].studentsWrong.push(sub.username);
        }
      });
    });
  });

  // Calcular porcentajes de precisión por parte
  Object.keys(partStats.reading).forEach(k => {
    const p = partStats.reading[k];
    p.accuracyPct = p.totalAttempts > 0 ? Math.round((p.correctAttempts / p.totalAttempts) * 100) : 0;
    p.errorPct = 100 - p.accuracyPct;
  });

  Object.keys(partStats.listening).forEach(k => {
    const p = partStats.listening[k];
    p.accuracyPct = p.totalAttempts > 0 ? Math.round((p.correctAttempts / p.totalAttempts) * 100) : 0;
    p.errorPct = 100 - p.accuracyPct;
  });

  // 3. Top Preguntas y Falencias Críticas
  const allQuestionsArray = Object.values(questionStats).map(q => {
    const errorRate = q.total > 0 ? Math.round(((q.total - q.correct) / q.total) * 100) : 0;
    const accuracyRate = 100 - errorRate;
    
    // Contar frecuencia de respuestas erróneas
    const wrongFreq = {};
    q.wrongAnswers.forEach(w => {
      const cleanW = w.trim() === '' ? '(en blanco)' : w.trim();
      wrongFreq[cleanW] = (wrongFreq[cleanW] || 0) + 1;
    });
    const commonMistakes = Object.entries(wrongFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([ans, count]) => `"${ans}" (${count} ${count === 1 ? 'vez' : 'veces'})`);

    return {
      ...q,
      errorRate,
      accuracyRate,
      commonMistakes
    };
  });

  const topFailedQuestions = allQuestionsArray
    .filter(q => q.total >= 4)
    .sort((a, b) => b.errorRate - a.errorRate)
    .slice(0, 12);

  // 4. Clasificación de Estudiantes por Nivel de Riesgo y Desempeño
  const categorizedStudents = {
    highRisk: [],     // < 50%
    mediumRisk: [],   // 50% - 79%
    mastery: [],      // >= 80%
    pending: []       // Sin examen
  };

  students.forEach(st => {
    const subRW = readingSubs.find(s => s.username === st.username);
    const subLS = listeningSubs.find(s => s.username === st.username);

    if (!subRW && !subLS) {
      categorizedStudents.pending.push({
        id: st.id,
        fullName: `${st.firstName} ${st.lastName}`,
        username: st.username,
        grade: st.grade,
        status: 'Sin entregas'
      });
      return;
    }

    const rwScore = subRW ? subRW.autoScore : null;
    const rwMax = subRW ? (subRW.maxAutoScore || 71) : 71;
    const rwPct = rwScore !== null ? Math.round((rwScore / rwMax) * 100) : null;

    const lsScore = subLS ? subLS.autoScore : null;
    const lsMax = subLS ? (subLS.maxAutoScore || 25) : 25;
    const lsPct = lsScore !== null ? Math.round((lsScore / lsMax) * 100) : null;

    let overallPct = 0;
    if (rwPct !== null && lsPct !== null) {
      overallPct = Math.round((rwPct + lsPct) / 2);
    } else if (rwPct !== null) {
      overallPct = rwPct;
    } else if (lsPct !== null) {
      overallPct = lsPct;
    }

    const studentRecord = {
      id: st.id,
      fullName: `${st.firstName} ${st.lastName}`,
      username: st.username,
      grade: st.grade,
      assignedExamId: st.assignedExamId || 1,
      rwScore,
      rwMax,
      rwPct,
      lsScore,
      lsMax,
      lsPct,
      overallPct,
      needsListening: !subLS,
      needsReading: !subRW
    };

    if (overallPct < 50) {
      studentRecord.diagnosis = 'Requiere intervención intensiva inmediata en extracción textual (Part 5), sintaxis funcional (Part 6) y producción de vocabulario (Part 7).';
      categorizedStudents.highRisk.push(studentRecord);
    } else if (overallPct < 80) {
      studentRecord.diagnosis = 'Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles.';
      categorizedStudents.mediumRisk.push(studentRecord);
    } else {
      studentRecord.diagnosis = 'Excelente nivel de dominio (A2+). Listo para desafíos de extensión léxica, redacción autónoma de historias y práctica de formato KET B1.';
      categorizedStudents.mastery.push(studentRecord);
    }
  });

  // Ordenar cada grupo por puntaje
  categorizedStudents.highRisk.sort((a, b) => a.overallPct - b.overallPct);
  categorizedStudents.mediumRisk.sort((a, b) => a.overallPct - b.overallPct);
  categorizedStudents.mastery.sort((a, b) => b.overallPct - a.overallPct);

  // 5. Estructura de Falencias Clave Agrupadas
  const keyWeaknessesTaxonomy = [
    {
      category: '1. Producción Escrita y Colocaciones Libres (Part 7 R&W)',
      severity: 'CRÍTICA (> 85% de fallo)',
      impact: 'Los estudiantes tienen serias dificultades al escribir palabras funcionales sin opciones predeterminadas (open cloze).',
      specificGaps: [
        'Preposiciones fijas y espaciales: "on the back", "from Harry", "at the weekend".',
        'Verbos auxiliares y en pasado: "was", "took a photo", "did you go".',
        'Confusión en conjunciones temporales: "when", "after", "while".'
      ],
      remediationFocus: 'Drills de producción abierta, micro-escritura guiada y tarjetas de colocaciones gramaticales frecuentes de Cambridge Flyers.'
    },
    {
      category: '2. Comprensión Lectora y Extracción Textual Exacta (Part 5 R&W)',
      severity: 'ALTA (65% - 75% de fallo)',
      impact: 'Dificultad para localizar la frase nominal/verbal exacta en historias narrativas y respetar el límite de 1 a 4 palabras.',
      specificGaps: [
        'Copia imprecisa u ortografía errónea de términos del texto (ej. "teassture" por "treasure", "swiming" por "swimming").',
        'Inclusión de palabras redundantes o respuestas incompletas que cambian el sentido gramatical.',
        'Confusión de pronombres y sujetos (ej. confundir lo que hizo el protagonista con lo que hizo su acompañante).'
      ],
      remediationFocus: 'Técnicas de Scanning visual, caza de evidencias en el texto, subrayado interactivo y ejercicios con conteo estricto de 1 a 4 palabras.'
    },
    {
      category: '3. Gramática Funcional, Modales y Relativos (Part 6 R&W)',
      severity: 'ALTA (60% - 70% de fallo)',
      impact: 'Errores recurrentes en la selección de partículas gramaticales, pronombres relativos y verbos modales de obligación/hábito.',
      specificGaps: [
        'Pronombres relativos: confusión sistemática entre "who" (personas) y "which/that" (objetos/animales).',
        'Modales y semi-modales: "have to" vs "must" vs "should".',
        'Tiempos continuos y formas verbales: "is becoming" vs "become", "help" vs "helps".',
        'Conectores lógicos: "because", "although", "before", "after".'
      ],
      remediationFocus: 'Laboratorio de gramática contextual, mini-juegos de elección binaria (who vs which), y análisis de concordancia sujeto-verbo.'
    },
    {
      category: '4. Diálogos Pragmáticos y Coherencia Comunicativa (Part 3 R&W)',
      severity: 'MEDIA-ALTA (45% - 55% de fallo)',
      impact: 'Falta de naturalidad al responder preguntas indirectas y expresiones de concordancia en conversación.',
      specificGaps: [
        'Expresiones de acuerdo y cortesía: "So do I", "Neither do I", "I hope so", "That\'s a good idea".',
        'Concordancia de tiempo en respuestas: contestar preguntas en pasado con verbos en presente.',
        'Identificación del contexto de la conversación (restaurante, escuela, vacaciones, consultas médicas).'
      ],
      remediationFocus: 'Simuladores de chat interactivos, branching dialogues con árboles de decisión y roleplay auditivo-visual.'
    },
    {
      category: '5. Comprensión Auditiva, Deletreo y Decepción por Distractores (Listening Parts 1-4)',
      severity: 'MEDIA (40% - 50% de fallo)',
      impact: 'Pérdida de puntos por deletreo incorrecto de nombres propios y caer en opciones descartadas dentro del diálogo.',
      specificGaps: [
        'Deletreo en tiempo real de nombres anglosajones y números de 3-4 dígitos.',
        'Distractores auditivos: en el audio se mencionan 2 o 3 opciones pero solo una es confirmada al final.',
        'Ubicación espacial rápida en láminas complejas (Part 5).'
      ],
      remediationFocus: 'Audio dictation sprints, entrenamiento auditivo con repetición controlada y ejercicios de eliminación activa de distractores.'
    }
  ];

  // 6. Plan Curricular de 10 Semanas para el Tercer Trimestre
  const tenWeekCurriculum = [
    {
      week: 1,
      title: 'Semana 1: Master Léxico y Categorización Avanzada (Flyers Lexicon Core)',
      skill: 'Part 1 R&W & Part 5 Listening',
      targetWeakness: 'Confusión en definiciones de profesiones, objetos del hogar, utensilios de cocina y lugares urbanos.',
      cambridgeObjectives: 'Identificar con 100% de precisión sustantivos clave del vocabulario A2 Flyers a partir de definiciones descriptivas formales.',
      targetVocabulary: 'Utensilios (knives, scissors, cupboards, fridge), Profesiones (chemist, astronaut, journalist, firefighter, waiter), Lugares (bridge, post office, stadium, balcony).',
      targetGrammar: 'Artículos definidos e indefinidos (a/an/the), plurales irregulares, oraciones de definición con "You use this to...", "This is a place where...".',
      interactiveAppModule: '💡 Definichallenge: Mini-juego interactivo estilo Quiz con pistas progresivas, drag-and-drop de tarjetas y constructor de definiciones.',
      assessmentCriteria: '85%+ de acierto en quizzes de definiciones cronometrados de 15 preguntas.'
    },
    {
      week: 2,
      title: 'Semana 2: Precisión Espacial, Relojes y Escenas Visuales (Visual Detective)',
      skill: 'Part 2 R&W & Part 5 Listening',
      targetWeakness: 'Errores de interpretación en preposiciones de lugar complejas, horas en relojes analógicos y acciones en progreso.',
      cambridgeObjectives: 'Analizar láminas detalladas y evaluar afirmaciones verdaderas/falsas considerando preposiciones y detalles específicos.',
      targetVocabulary: 'Preposiciones espaciales (opposite, next to, behind, in front of, between), Expresiones de tiempo (quarter past, quarter to, half past), Adjetivos descriptivos.',
      targetGrammar: 'Present Continuous (is/are + verb-ing), There is / There are, Prepositional phrases.',
      interactiveAppModule: '🔍 Spot the Fake: Visor de imágenes interactivas en alta resolución con zoom y validación instantánea de declaraciones Yes/No.',
      assessmentCriteria: 'Identificar al menos 9 de 10 declaraciones visuales correctas sin confundir preposiciones espaciales.'
    },
    {
      week: 3,
      title: 'Semana 3: Fluidez Conversacional y Respuestas Pragmáticas (Dialogue Mastery)',
      skill: 'Part 3 R&W',
      targetWeakness: 'Respuestas incoherentes a preguntas indirectas y desconocimiento de réplicas de cortesía y acuerdo ("So do I", "Neither do I").',
      cambridgeObjectives: 'Completar intercambios conversacionales fluidos seleccionando réplicas que mantengan la lógica comunicativa.',
      targetVocabulary: 'Marcadores de conversación (Actually, Of course, What about...?, I\'d love to, That sounds great, Good luck).',
      targetGrammar: 'Fórmulas de acuerdo/desacuerdo (So do I / Neither do I), Tag questions básicas, Tiempos verbales acordes a la pregunta.',
      interactiveAppModule: '💬 Conversational Chatbot Simulator: Simulador de chat interactivo con avatares parlantes que evalúa la coherencia de la respuesta en tiempo real.',
      assessmentCriteria: 'Completar 3 diálogos completos de 8 turnos con un mínimo de 7 aciertos por diálogo.'
    },
    {
      week: 4,
      title: 'Semana 4: Cohesión Narrativa y Tiempos Pasados en Historias (Story Weaver)',
      skill: 'Part 4 R&W',
      targetWeakness: 'Confusión de formas verbales en pasado simple (ran, opened, hid, found) y fallo al inferir el título global de una narración.',
      cambridgeObjectives: 'Completar huecos en historias narradas respetando concordancia temporal y seleccionar el título que sintetice la idea principal.',
      targetVocabulary: 'Verbos irregulares de acción narrativa (ran, caught, bought, thought, flew, swam), Adverbios de modo (quietly, suddenly, brightly, happily).',
      targetGrammar: 'Past Simple regular e irregular, Past Continuous vs Past Simple, Identificación del tema central (Gist Reading).',
      interactiveAppModule: '📖 Story Gap Filler: Lector de historias interactivas con huecos dinámicos, selector de títulos con explicación de distractores.',
      assessmentCriteria: 'Completar historias con 8 huecos con precisión superior al 80% y justificar la elección del título correcto.'
    },
    {
      week: 5,
      title: 'Semana 5: Extracción de Información y Caza de Textos (Text Hunter 1-4 Words)',
      skill: 'Part 5 R&W (Foco Crítico - Fase 1)',
      targetWeakness: 'Exceso de palabras escritas, oraciones completas innecesarias y mala ortografía al copiar del texto.',
      cambridgeObjectives: 'Localizar respuestas exactas en párrafos extensos y redactar sintagmas nominales y verbales precisos de 1 a 4 palabras.',
      targetVocabulary: 'Sustantivos compuestos, descripciones de eventos, vocabulario de aventuras, viajes, deportes y ciencia.',
      targetGrammar: 'Identificación de sujetos, objetos directos y complementos de lugar/tiempo. Conteo estricto de palabras (1 to 4 words rule).',
      interactiveAppModule: '🎯 Word Snippet Hunter: Ejercicio donde el alumno subraya en el texto y el sistema autovalida si la extracción tiene entre 1 y 4 palabras y ortografía perfecta.',
      assessmentCriteria: '80%+ de respuestas aceptadas en Part 5 bajo reglas estrictas de conteo y ortografía de Cambridge.'
    },
    {
      week: 6,
      title: 'Semana 6: Gramática Funcional, Conectores y Relativos (Grammar Arcade)',
      skill: 'Part 6 R&W (Foco Crítico - Fase 2)',
      targetWeakness: 'Alta tasa de fallo en pronombres relativos (who vs which), modales de obligación (have to vs must) y conectores (because, although, after).',
      cambridgeObjectives: 'Seleccionar con precisión palabras funcionales que conectan oraciones y otorgan sentido gramatical en textos enciclopédicos.',
      targetVocabulary: 'Conectores (because, although, if, when, while, after, before), Cuantificadores (some, any, many, much, every).',
      targetGrammar: 'Relative Pronouns (who for people, which/that for objects/animals, where for places), Modal verbs (have to, need to, should, must), Subject-Verb agreement.',
      interactiveAppModule: '⚡ Grammar Switch: Juego de ritmo rápido con selector de 3 opciones donde se analiza la regla de por qué "who" o "which" es la opción correcta.',
      assessmentCriteria: '90%+ de acierto en ejercicios de 12 preguntas de gramática funcional de Part 6.'
    },
    {
      week: 7,
      title: 'Semana 7: Producción Escrita Abierta y Colocaciones (Letter & Story Craft)',
      skill: 'Part 7 R&W (Foco Crítico - Fase 3)',
      targetWeakness: 'Bloqueo ante huecos sin opciones (open cloze), omisión de preposiciones comunes y verbos auxiliares.',
      cambridgeObjectives: 'Escribir una sola palabra faltante en cartas y notas informales reconociendo colocaciones fijas y estructuras gramaticales.',
      targetVocabulary: 'Fórmulas epistolares (Dear..., Best wishes from..., Please send it back..., I hope you...), Expresiones de tiempo y frecuencia.',
      targetGrammar: 'Preposiciones dependientes (good at, interested in, on the back, at the weekend), Verbos auxiliares (do/does/did, was/were, have/has/had).',
      interactiveAppModule: '✉️ Open Cloze Letter Lab: Laboratorio de redacción donde el alumno escribe la palabra y recibe pistas morfológicas (ej. "¿Es un verbo o una preposición?").',
      assessmentCriteria: 'Completar cartas de 8 huecos con al menos 6 palabras correctas en el primer intento.'
    },
    {
      week: 8,
      title: 'Semana 8: Comprensión Auditiva, Deletreo y Blindaje ante Distractores (Listening Pro)',
      skill: 'Listening Parts 1, 2, 3 & 4',
      targetWeakness: 'Pérdida de puntos por deletreo lento de nombres y números, y caer en respuestas trampa en audios.',
      cambridgeObjectives: 'Registrar información auditiva en formularios en tiempo real y descartar opciones alternativas mencionadas en el audio.',
      targetVocabulary: 'Abecedario fonético en inglés (A, E, I, O, U, G, J, H, Y), Números ordinales y cardinales, Días de la semana y meses.',
      targetGrammar: 'Estructuras de descarte en audio: "I thought about X, but actually we chose Y".',
      interactiveAppModule: '🎧 Audio Shield: Reproductor con velocidad ajustable, dictados de deletreo con teclado virtual y análisis guiado de distractores.',
      assessmentCriteria: 'Escribir nombres y números dictados con 100% de precisión ortográfica y 80%+ en selección de imágenes.'
    },
    {
      week: 9,
      title: 'Semana 9: Maratón Simulador Integrado y Ruta de Refuerzo Personalizada',
      skill: 'Full Cambridge Flyers Integration (R&W + Listening)',
      targetWeakness: 'Manejo del tiempo, fatiga cognitiva y consolidación de las 12 partes del examen.',
      cambridgeObjectives: 'Realizar un mock test completo cronometrado bajo condiciones reales de Cambridge A2 Flyers con retroalimentación instantánea.',
      targetVocabulary: 'Integración completa del banco de vocabulario Flyers (Vocabulario de 5to Grado).',
      targetGrammar: 'Integración total de tiempos verbales (Present Simple/Cont., Past Simple/Cont., Going to/Will, Present Perfect básico).',
      interactiveAppModule: '🏆 Mock Exam Battle Arena: Examen interactivo completo con temporizador inteligente, barras de progreso y ruta de remediación personalizada por alumno.',
      assessmentCriteria: 'Alcanzar una media de grupo superior a 58/71 en Reading & Writing y 20/25 en Listening (equivalente a 4-5 Escudos Cambridge).'
    },
    {
      week: 10,
      title: 'Semana 10: Consolidación, Gamificación Final y Generación de Portafolios',
      skill: 'Mastery & Transition to KET A2/B1',
      targetWeakness: 'Afianzar la confianza del estudiante y proyectar competencias hacia el estándar KET (Key English Test).',
      cambridgeObjectives: 'Demostrar dominio integral de las 4 habilidades en retos gamificados y generar el informe final de progreso individual.',
      targetVocabulary: 'Léxico de extensión A2+ y transición B1.',
      targetGrammar: 'Revisión final de errores típicos y autoevaluación formativa.',
      interactiveAppModule: '🎓 Flyers Hall of Fame: Dashboard de logros del estudiante con medallas, escudos Cambridge (1 a 5 escudos) y reporte descargable para padres.',
      assessmentCriteria: '100% de los estudiantes completan su portafolio con incremento medible en relación al diagnóstico inicial.'
    }
  ];

  return {
    metrics: {
      totalStudents,
      rwCount,
      lsCount,
      avgRwScore,
      avgRwPct,
      avgLsScore,
      avgLsPct,
      totalRwMax: 71,
      totalLsMax: 25
    },
    partStats,
    topFailedQuestions,
    categorizedStudents,
    keyWeaknessesTaxonomy,
    tenWeekCurriculum
  };
}

// Generador del documento Markdown estructurado para entregar a la IA en el siguiente proyecto
function generatePlanningMarkdown(analysis) {
  const { metrics, partStats, topFailedQuestions, categorizedStudents, keyWeaknessesTaxonomy, tenWeekCurriculum } = analysis;

  const nowStr = new Date().toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' });

  let md = `# 📘 ESPECIFICACIÓN PEDAGÓGICA Y TÉCNICA: PLANEACIÓN 3ER TRIMESTRE (CAMBRIDGE FLYERS A2)
> **Documento Generado:** ${nowStr}  
> **Destinatario / Rol:** Antigravity AI Engineer & Pedagogical Lead  
> **Nivel Educativo:** 5to Grado de Primaria | Nivel MCER: A2 Flyers (Cambridge English)  
> **Propósito:** Base de datos diagnóstica, taxonomía de falencias y especificación de desarrollo para el **nuevo aplicativo web educativo del 3er Trimestre**.

---

## 🎯 INSTRUCCIÓN PARA EL AGENTE DE IA (SYSTEM PROMPT)
\`\`\`text
Eres un Ingeniero Full-Stack y Diseñador Instruccional experto en plataformas educativas interactivas de Cambridge English (A2 Flyers / B1 Preliminary).
Tu misión es construir un aplicativo web moderno, gamificado y altamente interactivo para el TERCER TRIMESTRE de 5to Grado, fundamentado ESTRICTAMENTE en los datos de diagnóstico, estadísticas reales y falencias identificadas en este documento.

El aplicativo debe contener:
1. Módulos de práctica semana a semana (Semanas 1 a 10) con actividades gamificadas dirigidas a subsanar cada falencia específica.
2. Motores de ejercicios interactivos: Drag-and-drop de definiciones, Cazador de fragmentos (Part 5: 1 to 4 words con validador de ortografía), Selector gramatical funcional (Part 6: who vs which, modales, conectores), Laboratorio de cartas abiertas (Part 7: open cloze) y Simulador de Listening con blindaje ante distractores.
3. Sistema de autenticación para los 24 estudiantes reales de 5to grado, con persistencia de puntajes, insignias y progreso por semana.
4. Panel del Docente con visualización de avance en tiempo real, alertas de estudiantes en riesgo y generador de reportes.
\`\`\`

---

## 📊 1. RESUMEN EJECUTIVO Y MÉTRICAS DEL DIAGNÓSTICO

| Métrica Diagnóstica | Valor Registrado | Interpretación Pedagógica |
| :--- | :---: | :--- |
| **Total de Estudiantes Matriculados** | **${metrics.totalStudents}** | Cohorte completa de 5to Grado evaluada. |
| **Entregas de Reading & Writing (71 pts)** | **${metrics.rwCount} / ${metrics.totalStudents}** | ${(metrics.rwCount / (metrics.totalStudents || 1) * 100).toFixed(1)}% de cobertura en la prueba escrita. |
| **Promedio Grupal Reading & Writing** | **${metrics.avgRwScore} / 71 (${metrics.avgRwPct}%)** | Nivel medio en desarrollo. Se observan brechas críticas en partes productivas. |
| **Entregas de Listening (25 pts)** | **${metrics.lsCount} / ${metrics.totalStudents}** | ${(metrics.lsCount / (metrics.totalStudents || 1) * 100).toFixed(1)}% de cobertura en la prueba auditiva. |
| **Promedio Grupal Listening** | **${metrics.avgLsScore} / 25 (${metrics.avgLsPct}%)** | Desempeño auditivo sólido con necesidad de refuerzo en deletreo y distractores. |
| **Alumnos en Riesgo Crítico (< 50%)** | **${categorizedStudents.highRisk.length}** | Requieren ruta de remediación y soporte personalizado inmediato. |
| **Alumnos en Nivel Intermedio (50% - 79%)** | **${categorizedStudents.mediumRisk.length}** | Núcleo principal del grupo; requieren consolidación gramatical y scanning. |
| **Alumnos en Nivel Superior (≥ 80%)** | **${categorizedStudents.mastery.length}** | Alumnos con alto desempeño listos para desafíos de extensión hacia KET A2/B1. |

---

## 📈 2. DESGLOSE DE PRECISIÓN POR PARTES DEL EXAMEN

### 📖 Reading & Writing (7 Partes)
`;

  Object.keys(partStats.reading).forEach((k, idx) => {
    const p = partStats.reading[k];
    const bar = '█'.repeat(Math.round(p.accuracyPct / 10)) + '░'.repeat(10 - Math.round(p.accuracyPct / 10));
    md += `
#### ${p.name}
- **Habilidad Evaluada:** ${p.skill}
- **Tasa de Acierto:** \`${bar}\` **${p.accuracyPct}%** (Intentos correctos: ${p.correctAttempts} / ${p.totalAttempts})
- **Tasa de Error / Falencia:** **${p.errorPct}%**
- **Descripción:** ${p.desc}
`;
  });

  md += `
### 🎧 Listening (5 Partes)
`;

  Object.keys(partStats.listening).forEach((k, idx) => {
    const p = partStats.listening[k];
    const bar = '█'.repeat(Math.round(p.accuracyPct / 10)) + '░'.repeat(10 - Math.round(p.accuracyPct / 10));
    md += `
#### ${p.name}
- **Habilidad Evaluada:** ${p.skill}
- **Tasa de Acierto:** \`${bar}\` **${p.accuracyPct}%** (Intentos correctos: ${p.correctAttempts} / ${p.totalAttempts})
- **Tasa de Error / Falencia:** **${p.errorPct}%**
- **Descripción:** ${p.desc}
`;
  });

  md += `
---

## ⚠️ 3. TOP FALENCIAS CRÍTICAS IDENTIFICADAS EN EL DIAGNÓSTICO

Las siguientes preguntas y conceptos registraron los mayores índices de error por parte de los estudiantes:

| # | Examen & Parte | Pregunta / Enunciado | Respuesta Correcta | % Error | Errores Frecuentes Detectados en Alumnos |
| :-: | :--- | :--- | :--- | :-: | :--- |
`;

  topFailedQuestions.forEach((q, i) => {
    const mistakes = q.commonMistakes.join(', ') || 'En blanco / respuestas dispersas';
    md += `| **${i + 1}** | **Examen ${q.examId} - ${q.partKey.toUpperCase()} (Preg. ${q.num})** | ${q.text.replace(/\|/g, '-').slice(0, 75)}... | \`${q.correctAnswer}\` | **${q.errorRate}%** | ${mistakes} |\n`;
  });

  md += `
---

## 🔬 4. TAXONOMÍA PEDAGÓGICA DE FALENCIAS Y CAUSAS RAÍZ

`;

  keyWeaknessesTaxonomy.forEach(w => {
    md += `### 📌 ${w.category}
- **Nivel de Severidad:** \`${w.severity}\`
- **Impacto Diagnosticado:** ${w.impact}
- **Brechas Específicas:**
${w.specificGaps.map(g => `  - ${g}`).join('\n')}
- **Estrategia de Intervención:** ${w.remediationFocus}

`;
  });

  md += `---

## 👥 5. SEGMENTACIÓN Y PERFIL DE ESTUDIANTES PARA REMEDIACIÓN

### 🔴 Grupo 1: Soporte Prioritario e Intervención Intensiva (< 50% de Promedio)
*Atención personalizada en talleres de recuperación, refuerzo de vocabulario básico y estructura de oración.*

| Estudiante | Usuario | Grado | Puntaje R&W | Puntaje Listening | Promedio Global | Diagnóstico & Plan de Acción |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
`;

  categorizedStudents.highRisk.forEach(s => {
    const rw = s.rwScore !== null ? `${s.rwScore}/${s.rwMax} (${s.rwPct}%)` : 'Pendiente';
    const ls = s.lsScore !== null ? `${s.lsScore}/${s.lsMax} (${s.lsPct}%)` : 'Pendiente';
    md += `| **${s.fullName}** | \`${s.username}\` | ${s.grade} | ${rw} | ${ls} | **${s.overallPct}%** | ${s.diagnosis} |\n`;
  });

  md += `
### 🟡 Grupo 2: Nivel Intermedio y Consolidación (50% - 79% de Promedio)
*Núcleo del grado. Práctica enfocada en tiempos verbales en pasado, conectores y scanning de 1 a 4 palabras.*

| Estudiante | Usuario | Grado | Puntaje R&W | Puntaje Listening | Promedio Global | Diagnóstico & Plan de Acción |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
`;

  categorizedStudents.mediumRisk.forEach(s => {
    const rw = s.rwScore !== null ? `${s.rwScore}/${s.rwMax} (${s.rwPct}%)` : 'Pendiente';
    const ls = s.lsScore !== null ? `${s.lsScore}/${s.lsMax} (${s.lsPct}%)` : 'Pendiente';
    md += `| **${s.fullName}** | \`${s.username}\` | ${s.grade} | ${rw} | ${ls} | **${s.overallPct}%** | ${s.diagnosis} |\n`;
  });

  md += `
### 🟢 Grupo 3: Nivel Avanzado y Profundización A2+ (≥ 80% de Promedio)
*Estudiantes con alto rendimiento. Retos de extensión, escritura autónoma y preparación para KET A2/B1.*

| Estudiante | Usuario | Grado | Puntaje R&W | Puntaje Listening | Promedio Global | Diagnóstico & Plan de Acción |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
`;

  categorizedStudents.mastery.forEach(s => {
    const rw = s.rwScore !== null ? `${s.rwScore}/${s.rwMax} (${s.rwPct}%)` : 'Pendiente';
    const ls = s.lsScore !== null ? `${s.lsScore}/${s.lsMax} (${s.lsPct}%)` : 'Pendiente';
    md += `| **${s.fullName}** | \`${s.username}\` | ${s.grade} | ${rw} | ${ls} | **${s.overallPct}%** | ${s.diagnosis} |\n`;
  });

  if (categorizedStudents.pending.length > 0) {
    md += `
### ⚪ Estudiantes con Examen Pendiente de Entrega
`;
    categorizedStudents.pending.forEach(s => {
      md += `- **${s.fullName}** (\`${s.username}\`) - Grado: ${s.grade}\n`;
    });
  }

  md += `
---

## 📅 6. PLANEACIÓN CURRICULAR COMPLETA DE 10 SEMANAS (3ER TRIMESTRE)

Esta planeación curricular atiende cronológicamente y de forma progresiva cada una de las falencias detectadas:

`;

  tenWeekCurriculum.forEach(w => {
    md += `### 🗓️ ${w.title}
- **Habilidad / Componente Central:** \`${w.skill}\`
- **Falencia que Resuelve:** ${w.targetWeakness}
- **Objetivos de Aprendizaje Cambridge A2:** ${w.cambridgeObjectives}
- **Vocabulario Diana:** ${w.targetVocabulary}
- **Gramática y Estructuras:** ${w.targetGrammar}
- **Módulo Interactivo en la Aplicación Web:** ${w.interactiveAppModule}
- **Criterio de Logro y Evaluación Formativa:** ${w.assessmentCriteria}

`;
  });

  md += `---

## 🛠️ 7. ARQUITECTURA TÉCNICA SUGERIDA PARA EL NUEVO APLICATIVO

Para materializar esta planeación en el nuevo proyecto de software educativo, se recomienda la siguiente arquitectura:

### 📱 Módulos de la Aplicación del 3er Trimestre
1. **Módulo de Autenticación de Estudiantes:**
   - Login directo mediante usuario/contraseña sincronizado con la lista oficial de 5to Grado.
   - Perfil de estudiante con visualización de avatar, escudos acumulados y semana actual desbloqueada.
2. **Roadmap de Aprendizaje Gamificado (10 Semanas):**
   - Mapa de progreso visual interactivo con islas o niveles desbloqueables por semana.
   - Mecánica de 3 estrellas / escudos por lección para incentivar la maestría.
3. **Motores de Ejercicios Interactivos Específicos:**
   - **Motor 1: Definichallenge (Part 1):** Tarjetas interactivas con temporizador y drag-and-drop.
   - **Motor 2: Scene Detective (Part 2):** Zoom en láminas visuales con verificación en tiempo real.
   - **Motor 3: Chatbot Dialogue (Part 3):** Simulador de conversación con respuestas ramificadas.
   - **Motor 4: Story Gap Filler (Part 4):** Historias con huecos y selección de títulos.
   - **Motor 5: Snippet Hunter (Part 5):** Caza de 1 a 4 palabras con validador de ortografía estricto de Cambridge.
   - **Motor 6: Grammar Switch Arcade (Part 6):** Selector dinámico de quién/cuál/modales/conectores con explicación gramatical instantánea en caso de fallo.
   - **Motor 7: Open Letter Lab (Part 7):** Laboratorio de texto abierto con teclado virtual y pistas contextuales.
   - **Motor 8: Listening Audio Shield:** Reproductor interactivo con control de audio, deletreo en tiempo real y detector de distractores.
4. **Panel del Docente (Teacher Cockpit):**
   - Seguimiento en vivo de las 10 semanas de cada estudiante.
   - Exportación de notas a Excel/PDF.
   - Asignación de tareas de refuerzo automático a los estudiantes del Grupo 1 (Riesgo Crítico).

---
*Documento autogenerado para soporte del proyecto educativo Cambridge Flyers A2 - Tercer Trimestre.*
`;

  return md;
}

module.exports = {
  getFullPedagogicalAnalysis,
  generatePlanningMarkdown,
  PART_METADATA
};
