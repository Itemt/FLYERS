# 📘 ESPECIFICACIÓN PEDAGÓGICA Y TÉCNICA: PLANEACIÓN 3ER TRIMESTRE (CAMBRIDGE FLYERS A2)
> **Documento Generado:** 25 de agosto de 2026  
> **Destinatario / Rol:** Antigravity AI Engineer & Pedagogical Lead  
> **Nivel Educativo:** 5to Grado de Primaria | Nivel MCER: A2 Flyers (Cambridge English)  
> **Propósito:** Base de datos diagnóstica, taxonomía de falencias y especificación de desarrollo para el **nuevo aplicativo web educativo del 3er Trimestre**.

---

## 🎯 INSTRUCCIÓN PARA EL AGENTE DE IA (SYSTEM PROMPT)
```text
Eres un Ingeniero Full-Stack y Diseñador Instruccional experto en plataformas educativas interactivas de Cambridge English (A2 Flyers / B1 Preliminary).
Tu misión es construir un aplicativo web moderno, gamificado y altamente interactivo para el TERCER TRIMESTRE de 5to Grado, fundamentado ESTRICTAMENTE en los datos de diagnóstico, estadísticas reales y falencias identificadas en este documento.

El aplicativo debe contener:
1. Módulos de práctica semana a semana (Semanas 1 a 10) con actividades gamificadas dirigidas a subsanar cada falencia específica.
2. Motores de ejercicios interactivos: Drag-and-drop de definiciones, Cazador de fragmentos (Part 5: 1 to 4 words con validador de ortografía), Selector gramatical funcional (Part 6: who vs which, modales, conectores), Laboratorio de cartas abiertas (Part 7: open cloze) y Simulador de Listening con blindaje ante distractores.
3. Sistema de autenticación para los 24 estudiantes reales de 5to grado, con persistencia de puntajes, insignias y progreso por semana.
4. Panel del Docente con visualización de avance en tiempo real, alertas de estudiantes en riesgo y generador de reportes.
```

---

## 📊 1. RESUMEN EJECUTIVO Y MÉTRICAS DEL DIAGNÓSTICO

| Métrica Diagnóstica | Valor Registrado | Interpretación Pedagógica |
| :--- | :---: | :--- |
| **Total de Estudiantes Matriculados** | **24** | Cohorte completa de 5to Grado evaluada. |
| **Entregas de Reading & Writing (71 pts)** | **22 / 24** | 91.7% de cobertura en la prueba escrita. |
| **Promedio Grupal Reading & Writing** | **37.0 / 71 (52%)** | Nivel medio en desarrollo. Se observan brechas críticas en partes productivas. |
| **Entregas de Listening (25 pts)** | **16 / 24** | 66.7% de cobertura en la prueba auditiva. |
| **Promedio Grupal Listening** | **17.3 / 25 (63%)** | Desempeño auditivo sólido con necesidad de refuerzo en deletreo y distractores. |
| **Alumnos en Riesgo Crítico (< 50%)** | **7** | Requieren ruta de remediación y soporte personalizado inmediato. |
| **Alumnos en Nivel Intermedio (50% - 79%)** | **15** | Núcleo principal del grupo; requieren consolidación gramatical y scanning. |
| **Alumnos en Nivel Superior (≥ 80%)** | **1** | Alumnos con alto desempeño listos para desafíos de extensión hacia KET A2/B1. |

---

## 📈 2. DESGLOSE DE PRECISIÓN POR PARTES DEL EXAMEN

### 📖 Reading & Writing (7 Partes)

#### Part 1: Vocabulario y Definiciones
- **Habilidad Evaluada:** Léxico y Reconocimiento Conceptual
- **Tasa de Acierto:** `███████░░░` **68%** (Intentos correctos: 224 / 330)
- **Tasa de Error / Falencia:** **32%**
- **Descripción:** Emparejar definiciones con sustantivos y artículos (animales, objetos del hogar, profesiones, comida).

#### Part 2: Comprensión Visual (Yes/No)
- **Habilidad Evaluada:** Comprensión Espacial y Visual
- **Tasa de Acierto:** `████████░░` **75%** (Intentos correctos: 165 / 220)
- **Tasa de Error / Falencia:** **25%**
- **Descripción:** Interpretar escenas visuales, preposiciones de lugar, acciones en progreso y horas en reloj.

#### Part 3: Diálogos y Conversación
- **Habilidad Evaluada:** Pragmática y Lenguaje Funcional
- **Tasa de Acierto:** `██████░░░░` **55%** (Intentos correctos: 97 / 176)
- **Tasa de Error / Falencia:** **45%**
- **Descripción:** Completar conversaciones seleccionando respuestas comunicativas adecuadas y expresiones idiomáticas.

#### Part 4: Texto con Huecos (Cloze & Gramática)
- **Habilidad Evaluada:** Cohesión Narrativa y Gramática en Contexto
- **Tasa de Acierto:** `████░░░░░░` **43%** (Intentos correctos: 76 / 176)
- **Tasa de Error / Falencia:** **57%**
- **Descripción:** Completar historias con palabras contextuales (pasado simple, adjetivos, conectores) y elegir el mejor título.

#### Part 5: Comprensión Lectora y Extracción Textual
- **Habilidad Evaluada:** Extracción de Información y Scanning
- **Tasa de Acierto:** `████░░░░░░` **37%** (Intentos correctos: 81 / 220)
- **Tasa de Error / Falencia:** **63%**
- **Descripción:** Completar oraciones con 1 a 4 palabras exactas extraídas de una historia narrada.

#### Part 6: Gramática Funcional (Open Cloze Opciones)
- **Habilidad Evaluada:** Estructuras Gramaticales y Sintaxis
- **Tasa de Acierto:** `█████░░░░░` **47%** (Intentos correctos: 124 / 264)
- **Tasa de Error / Falencia:** **53%**
- **Descripción:** Elegir palabras funcionales: pronombres relativos (who/which), modales (have to/must), conectores y preposiciones.

#### Part 7: Escritura Guiada y Carta (Sin Opciones)
- **Habilidad Evaluada:** Producción Escrita y Colocaciones
- **Tasa de Acierto:** `███░░░░░░░` **27%** (Intentos correctos: 47 / 176)
- **Tasa de Error / Falencia:** **73%**
- **Descripción:** Escribir una sola palabra faltante en una carta o texto descriptivo sin lista de opciones previas.

### 🎧 Listening (5 Partes)

#### Listening Part 1: Identificación de Personas
- **Habilidad Evaluada:** Discriminación Auditiva de Acciones y Ropa
- **Tasa de Acierto:** `████████░░` **83%** (Intentos correctos: 66 / 80)
- **Tasa de Error / Falencia:** **17%**
- **Descripción:** Trazar líneas hacia la persona correcta según descripciones de vestimenta, acciones y nombres.

#### Listening Part 2: Form Filling y Deletreo
- **Habilidad Evaluada:** Escritura de Nombres, Números y Fechas
- **Tasa de Acierto:** `███████░░░` **65%** (Intentos correctos: 52 / 80)
- **Tasa de Error / Falencia:** **35%**
- **Descripción:** Tomar notas y escribir nombres deletreados, números telefónicos, edades y lugares.

#### Listening Part 3: Emparejamiento de Días y Lugares
- **Habilidad Evaluada:** Comprensión de Rutinas y Conectores de Tiempo
- **Tasa de Acierto:** `███████░░░` **71%** (Intentos correctos: 57 / 80)
- **Tasa de Error / Falencia:** **29%**
- **Descripción:** Asociar actividades con días de la semana, objetos y lugares específicos.

#### Listening Part 4: Opción Múltiple (3 Imágenes)
- **Habilidad Evaluada:** Escucha para Información Específica
- **Tasa de Acierto:** `█████████░` **85%** (Intentos correctos: 68 / 80)
- **Tasa de Error / Falencia:** **15%**
- **Descripción:** Identificar la imagen correcta descartando distractores en conversaciones cortas.

#### Listening Part 5: Instrucciones de Color y Dibujo
- **Habilidad Evaluada:** Seguimiento de Instrucciones Espaciales Complejas
- **Tasa de Acierto:** `████░░░░░░` **43%** (Intentos correctos: 34 / 80)
- **Tasa de Error / Falencia:** **57%**
- **Descripción:** Colorear objetos específicos y escribir palabras según indicaciones precisas.

---

## ⚠️ 3. TOP FALENCIAS CRÍTICAS IDENTIFICADAS EN EL DIAGNÓSTICO

Las siguientes preguntas y conceptos registraron los mayores índices de error por parte de los estudiantes:

| # | Examen & Parte | Pregunta / Enunciado | Respuesta Correcta | % Error | Errores Frecuentes Detectados en Alumnos |
| :-: | :--- | :--- | :--- | :-: | :--- |
| **1** | **Examen 3 - PART7 (Preg. 3)** | We have decided to name (3) _____ Barnaby.... | `him` | **100%** | "the" (1 vez), "roger" (1 vez), "it" (1 vez) |
| **2** | **Examen 3 - PART7 (Preg. 8)** | Write back soon! Your friend, (8) _____.... | `Leo` | **100%** | "bye" (2 veces), "(en blanco)" (2 veces), "song" (1 vez) |
| **3** | **Examen 1 - PART1 (Preg. 10)** | People have these every day. Breakfast is one of them.... | `meals` | **100%** | "butter" (3 veces), "chicken" (2 veces), "cupboards" (1 vez) |
| **4** | **Examen 1 - PART4 (Preg. 4)** | Question 4... | `ran` | **100%** | "closed" (3 veces), "quietly" (2 veces), "sleeping" (1 vez) |
| **5** | **Examen 1 - PART5 (Preg. 6)** | Mum and Betty looked everywhere, but they _____ the doll.... | `couldn't find / couldn't see / could not find / could not see` | **100%** | "can't find" (2 veces), "lost" (1 vez), "(en blanco)" (1 vez) |
| **6** | **Examen 1 - PART5 (Preg. 7)** | _____ brought the doll to Emma.... | `Treasure / Betty's dog / the dog / Treasure the dog` | **100%** | "teassture" (2 veces), "betty" (2 veces), "I" (1 vez) |
| **7** | **Examen 1 - PART7 (Preg. 5)** | I have written my name and address (5) _____ the back.... | `on / across / at` | **100%** | "in" (2 veces), "have" (2 veces), "to" (1 vez) |
| **8** | **Examen 1 - PART7 (Preg. 8)** | Best wishes (8) _____ Harry Green.... | `from` | **100%** | "are" (5 veces), "is" (1 vez), "my" (1 vez) |
| **9** | **Examen 2 - PART5 (Preg. 3)** | There were _____ in the water with the children.... | `some silver fish / silver fish / fish` | **100%** | "swim brief" (3 veces), "(en blanco)" (2 veces), "swiming" (1 vez) |
| **10** | **Examen 2 - PART7 (Preg. 8)** | Please reply as soon (8) _____ possible. Your friend, Alex... | `as` | **100%** | "a" (3 veces), "in" (1 vez), "but" (1 vez) |
| **11** | **Examen 3 - LPART5 (Preg. 3)** | What is the dog's name?... | `Barney / barney / BARNEY` | **100%** | "baoney" (1 vez), "boney" (1 vez), "beainey" (1 vez) |
| **12** | **Examen 1 - LPART5 (Preg. 3)** | What is the dog's name?... | `Barney / barney / BARNEY` | **100%** | "bunny" (2 veces), "bunnie" (1 vez), "barnye" (1 vez) |

---

## 🔬 4. TAXONOMÍA PEDAGÓGICA DE FALENCIAS Y CAUSAS RAÍZ

### 📌 1. Producción Escrita y Colocaciones Libres (Part 7 R&W)
- **Nivel de Severidad:** `CRÍTICA (> 85% de fallo)`
- **Impacto Diagnosticado:** Los estudiantes tienen serias dificultades al escribir palabras funcionales sin opciones predeterminadas (open cloze).
- **Brechas Específicas:**
  - Preposiciones fijas y espaciales: "on the back", "from Harry", "at the weekend".
  - Verbos auxiliares y en pasado: "was", "took a photo", "did you go".
  - Confusión en conjunciones temporales: "when", "after", "while".
- **Estrategia de Intervención:** Drills de producción abierta, micro-escritura guiada y tarjetas de colocaciones gramaticales frecuentes de Cambridge Flyers.

### 📌 2. Comprensión Lectora y Extracción Textual Exacta (Part 5 R&W)
- **Nivel de Severidad:** `ALTA (65% - 75% de fallo)`
- **Impacto Diagnosticado:** Dificultad para localizar la frase nominal/verbal exacta en historias narrativas y respetar el límite de 1 a 4 palabras.
- **Brechas Específicas:**
  - Copia imprecisa u ortografía errónea de términos del texto (ej. "teassture" por "treasure", "swiming" por "swimming").
  - Inclusión de palabras redundantes o respuestas incompletas que cambian el sentido gramatical.
  - Confusión de pronombres y sujetos (ej. confundir lo que hizo el protagonista con lo que hizo su acompañante).
- **Estrategia de Intervención:** Técnicas de Scanning visual, caza de evidencias en el texto, subrayado interactivo y ejercicios con conteo estricto de 1 a 4 palabras.

### 📌 3. Gramática Funcional, Modales y Relativos (Part 6 R&W)
- **Nivel de Severidad:** `ALTA (60% - 70% de fallo)`
- **Impacto Diagnosticado:** Errores recurrentes en la selección de partículas gramaticales, pronombres relativos y verbos modales de obligación/hábito.
- **Brechas Específicas:**
  - Pronombres relativos: confusión sistemática entre "who" (personas) y "which/that" (objetos/animales).
  - Modales y semi-modales: "have to" vs "must" vs "should".
  - Tiempos continuos y formas verbales: "is becoming" vs "become", "help" vs "helps".
  - Conectores lógicos: "because", "although", "before", "after".
- **Estrategia de Intervención:** Laboratorio de gramática contextual, mini-juegos de elección binaria (who vs which), y análisis de concordancia sujeto-verbo.

### 📌 4. Diálogos Pragmáticos y Coherencia Comunicativa (Part 3 R&W)
- **Nivel de Severidad:** `MEDIA-ALTA (45% - 55% de fallo)`
- **Impacto Diagnosticado:** Falta de naturalidad al responder preguntas indirectas y expresiones de concordancia en conversación.
- **Brechas Específicas:**
  - Expresiones de acuerdo y cortesía: "So do I", "Neither do I", "I hope so", "That's a good idea".
  - Concordancia de tiempo en respuestas: contestar preguntas en pasado con verbos en presente.
  - Identificación del contexto de la conversación (restaurante, escuela, vacaciones, consultas médicas).
- **Estrategia de Intervención:** Simuladores de chat interactivos, branching dialogues con árboles de decisión y roleplay auditivo-visual.

### 📌 5. Comprensión Auditiva, Deletreo y Decepción por Distractores (Listening Parts 1-4)
- **Nivel de Severidad:** `MEDIA (40% - 50% de fallo)`
- **Impacto Diagnosticado:** Pérdida de puntos por deletreo incorrecto de nombres propios y caer en opciones descartadas dentro del diálogo.
- **Brechas Específicas:**
  - Deletreo en tiempo real de nombres anglosajones y números de 3-4 dígitos.
  - Distractores auditivos: en el audio se mencionan 2 o 3 opciones pero solo una es confirmada al final.
  - Ubicación espacial rápida en láminas complejas (Part 5).
- **Estrategia de Intervención:** Audio dictation sprints, entrenamiento auditivo con repetición controlada y ejercicios de eliminación activa de distractores.

---

## 👥 5. SEGMENTACIÓN Y PERFIL DE ESTUDIANTES PARA REMEDIACIÓN

### 🔴 Grupo 1: Soporte Prioritario e Intervención Intensiva (< 50% de Promedio)
*Atención personalizada en talleres de recuperación, refuerzo de vocabulario básico y estructura de oración.*

| Estudiante | Usuario | Grado | Puntaje R&W | Puntaje Listening | Promedio Global | Diagnóstico & Plan de Acción |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Joseph Adrián Rincón Jaramillo** | `josephadrianrincon` | 5to | Pendiente | 0/65 (0%) | **0%** | Requiere intervención intensiva inmediata en extracción textual (Part 5), sintaxis funcional (Part 6) y producción de vocabulario (Part 7). |
| **Sharlot Mejía Acosta** | `sharlotmejia` | 5to | 23/71 (32%) | 4/25 (16%) | **24%** | Requiere intervención intensiva inmediata en extracción textual (Part 5), sintaxis funcional (Part 6) y producción de vocabulario (Part 7). |
| **Thaliana Arzuza Ortega** | `thalianaarzuza` | 5to | 23/71 (32%) | Pendiente | **32%** | Requiere intervención intensiva inmediata en extracción textual (Part 5), sintaxis funcional (Part 6) y producción de vocabulario (Part 7). |
| **Roger David Díaz Gutiérrez** | `rogerdaviddiaz` | 5to | 24/71 (34%) | Pendiente | **34%** | Requiere intervención intensiva inmediata en extracción textual (Part 5), sintaxis funcional (Part 6) y producción de vocabulario (Part 7). |
| **Marian Archila Mantilla** | `marianarchila` | 5to | 27/71 (38%) | Pendiente | **38%** | Requiere intervención intensiva inmediata en extracción textual (Part 5), sintaxis funcional (Part 6) y producción de vocabulario (Part 7). |
| **Emma Jiménez Villamizar** | `emmajimenez` | 5to | 34/71 (48%) | Pendiente | **48%** | Requiere intervención intensiva inmediata en extracción textual (Part 5), sintaxis funcional (Part 6) y producción de vocabulario (Part 7). |
| **María Paz Moreno Ayala** | `mariapazmoreno` | 5to | 35/71 (49%) | Pendiente | **49%** | Requiere intervención intensiva inmediata en extracción textual (Part 5), sintaxis funcional (Part 6) y producción de vocabulario (Part 7). |

### 🟡 Grupo 2: Nivel Intermedio y Consolidación (50% - 79% de Promedio)
*Núcleo del grado. Práctica enfocada en tiempos verbales en pasado, conectores y scanning de 1 a 4 palabras.*

| Estudiante | Usuario | Grado | Puntaje R&W | Puntaje Listening | Promedio Global | Diagnóstico & Plan de Acción |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Isabel Sofía Daza Vega** | `isabelsofiadaza` | 5to | 28/71 (39%) | 16/25 (64%) | **52%** | Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles. |
| **Allison Dussán Pico** | `allisondussan` | 5to | 20/71 (28%) | 19/25 (76%) | **52%** | Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles. |
| **Keli Valentina Calderón Cardozo** | `kelivalentinacalderon` | 5to | 20/71 (28%) | 20/25 (80%) | **54%** | Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles. |
| **Gabriela Marcela Mujica Molina** | `gabrielamarcelamujica` | 5to | 38/71 (54%) | Pendiente | **54%** | Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles. |
| **Samantha Tirado García** | `samanthatirado` | 5to | 33/71 (46%) | 16/25 (64%) | **55%** | Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles. |
| **Salomé Casas Cáceres** | `salomecasas` | 5to | 32/71 (45%) | 22/25 (88%) | **67%** | Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles. |
| **María Fernanda Díaz Benítez** | `mariafernandadiaz` | 5to | 37/71 (52%) | 21/25 (84%) | **68%** | Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles. |
| **Isabella Solano Zambrano** | `isabellasolano` | 5to | 45/71 (63%) | 18/25 (72%) | **68%** | Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles. |
| **María Victoria Toro Angarita** | `mariavictoriatoro` | 5to | 43/71 (61%) | 19/25 (76%) | **69%** | Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles. |
| **Juan José Caballero Arrieta** | `juanjosecaballero` | 5to | 50/71 (70%) | 18/25 (72%) | **71%** | Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles. |
| **Sebastián Jiménez Ruiz** | `sebastianjimenez` | 5to | 51/71 (72%) | 19/25 (76%) | **74%** | Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles. |
| **Carlota Ahumada Ortegón** | `carlotaahumada` | 5to | 54/71 (76%) | Pendiente | **76%** | Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles. |
| **Gisell Pérez Santos** | `gisellperez` | 5to | 39/71 (55%) | 24/25 (96%) | **76%** | Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles. |
| **Carlos Andrés Romero Hernández** | `carlosandresromero` | 5to | 51/71 (72%) | 20/25 (80%) | **76%** | Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles. |
| **Emma Sophia Hernández Borrero** | `emmasophiahernandez` | 5to | 49/71 (69%) | 21/25 (84%) | **77%** | Nivel intermedio consolidado. Requiere afinar tiempos verbales en pasado, preposiciones complejas y comprensión auditiva de detalles. |

### 🟢 Grupo 3: Nivel Avanzado y Profundización A2+ (≥ 80% de Promedio)
*Estudiantes con alto rendimiento. Retos de extensión, escritura autónoma y preparación para KET A2/B1.*

| Estudiante | Usuario | Grado | Puntaje R&W | Puntaje Listening | Promedio Global | Diagnóstico & Plan de Acción |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Santiago Gaona Rodelo** | `santiagogaona` | 5to | 58/71 (82%) | 20/25 (80%) | **81%** | Excelente nivel de dominio (A2+). Listo para desafíos de extensión léxica, redacción autónoma de historias y práctica de formato KET B1. |

### ⚪ Estudiantes con Examen Pendiente de Entrega
- **Joshua Mora Chinchilla** (`joshuamora`) - Grado: 5to

---

## 📅 6. PLANEACIÓN CURRICULAR COMPLETA DE 10 SEMANAS (3ER TRIMESTRE)

Esta planeación curricular atiende cronológicamente y de forma progresiva cada una de las falencias detectadas:

### 🗓️ Semana 1: Master Léxico y Categorización Avanzada (Flyers Lexicon Core)
- **Habilidad / Componente Central:** `Part 1 R&W & Part 5 Listening`
- **Falencia que Resuelve:** Confusión en definiciones de profesiones, objetos del hogar, utensilios de cocina y lugares urbanos.
- **Objetivos de Aprendizaje Cambridge A2:** Identificar con 100% de precisión sustantivos clave del vocabulario A2 Flyers a partir de definiciones descriptivas formales.
- **Vocabulario Diana:** Utensilios (knives, scissors, cupboards, fridge), Profesiones (chemist, astronaut, journalist, firefighter, waiter), Lugares (bridge, post office, stadium, balcony).
- **Gramática y Estructuras:** Artículos definidos e indefinidos (a/an/the), plurales irregulares, oraciones de definición con "You use this to...", "This is a place where...".
- **Módulo Interactivo en la Aplicación Web:** 💡 Definichallenge: Mini-juego interactivo estilo Quiz con pistas progresivas, drag-and-drop de tarjetas y constructor de definiciones.
- **Criterio de Logro y Evaluación Formativa:** 85%+ de acierto en quizzes de definiciones cronometrados de 15 preguntas.

### 🗓️ Semana 2: Precisión Espacial, Relojes y Escenas Visuales (Visual Detective)
- **Habilidad / Componente Central:** `Part 2 R&W & Part 5 Listening`
- **Falencia que Resuelve:** Errores de interpretación en preposiciones de lugar complejas, horas en relojes analógicos y acciones en progreso.
- **Objetivos de Aprendizaje Cambridge A2:** Analizar láminas detalladas y evaluar afirmaciones verdaderas/falsas considerando preposiciones y detalles específicos.
- **Vocabulario Diana:** Preposiciones espaciales (opposite, next to, behind, in front of, between), Expresiones de tiempo (quarter past, quarter to, half past), Adjetivos descriptivos.
- **Gramática y Estructuras:** Present Continuous (is/are + verb-ing), There is / There are, Prepositional phrases.
- **Módulo Interactivo en la Aplicación Web:** 🔍 Spot the Fake: Visor de imágenes interactivas en alta resolución con zoom y validación instantánea de declaraciones Yes/No.
- **Criterio de Logro y Evaluación Formativa:** Identificar al menos 9 de 10 declaraciones visuales correctas sin confundir preposiciones espaciales.

### 🗓️ Semana 3: Fluidez Conversacional y Respuestas Pragmáticas (Dialogue Mastery)
- **Habilidad / Componente Central:** `Part 3 R&W`
- **Falencia que Resuelve:** Respuestas incoherentes a preguntas indirectas y desconocimiento de réplicas de cortesía y acuerdo ("So do I", "Neither do I").
- **Objetivos de Aprendizaje Cambridge A2:** Completar intercambios conversacionales fluidos seleccionando réplicas que mantengan la lógica comunicativa.
- **Vocabulario Diana:** Marcadores de conversación (Actually, Of course, What about...?, I'd love to, That sounds great, Good luck).
- **Gramática y Estructuras:** Fórmulas de acuerdo/desacuerdo (So do I / Neither do I), Tag questions básicas, Tiempos verbales acordes a la pregunta.
- **Módulo Interactivo en la Aplicación Web:** 💬 Conversational Chatbot Simulator: Simulador de chat interactivo con avatares parlantes que evalúa la coherencia de la respuesta en tiempo real.
- **Criterio de Logro y Evaluación Formativa:** Completar 3 diálogos completos de 8 turnos con un mínimo de 7 aciertos por diálogo.

### 🗓️ Semana 4: Cohesión Narrativa y Tiempos Pasados en Historias (Story Weaver)
- **Habilidad / Componente Central:** `Part 4 R&W`
- **Falencia que Resuelve:** Confusión de formas verbales en pasado simple (ran, opened, hid, found) y fallo al inferir el título global de una narración.
- **Objetivos de Aprendizaje Cambridge A2:** Completar huecos en historias narradas respetando concordancia temporal y seleccionar el título que sintetice la idea principal.
- **Vocabulario Diana:** Verbos irregulares de acción narrativa (ran, caught, bought, thought, flew, swam), Adverbios de modo (quietly, suddenly, brightly, happily).
- **Gramática y Estructuras:** Past Simple regular e irregular, Past Continuous vs Past Simple, Identificación del tema central (Gist Reading).
- **Módulo Interactivo en la Aplicación Web:** 📖 Story Gap Filler: Lector de historias interactivas con huecos dinámicos, selector de títulos con explicación de distractores.
- **Criterio de Logro y Evaluación Formativa:** Completar historias con 8 huecos con precisión superior al 80% y justificar la elección del título correcto.

### 🗓️ Semana 5: Extracción de Información y Caza de Textos (Text Hunter 1-4 Words)
- **Habilidad / Componente Central:** `Part 5 R&W (Foco Crítico - Fase 1)`
- **Falencia que Resuelve:** Exceso de palabras escritas, oraciones completas innecesarias y mala ortografía al copiar del texto.
- **Objetivos de Aprendizaje Cambridge A2:** Localizar respuestas exactas en párrafos extensos y redactar sintagmas nominales y verbales precisos de 1 a 4 palabras.
- **Vocabulario Diana:** Sustantivos compuestos, descripciones de eventos, vocabulario de aventuras, viajes, deportes y ciencia.
- **Gramática y Estructuras:** Identificación de sujetos, objetos directos y complementos de lugar/tiempo. Conteo estricto de palabras (1 to 4 words rule).
- **Módulo Interactivo en la Aplicación Web:** 🎯 Word Snippet Hunter: Ejercicio donde el alumno subraya en el texto y el sistema autovalida si la extracción tiene entre 1 y 4 palabras y ortografía perfecta.
- **Criterio de Logro y Evaluación Formativa:** 80%+ de respuestas aceptadas en Part 5 bajo reglas estrictas de conteo y ortografía de Cambridge.

### 🗓️ Semana 6: Gramática Funcional, Conectores y Relativos (Grammar Arcade)
- **Habilidad / Componente Central:** `Part 6 R&W (Foco Crítico - Fase 2)`
- **Falencia que Resuelve:** Alta tasa de fallo en pronombres relativos (who vs which), modales de obligación (have to vs must) y conectores (because, although, after).
- **Objetivos de Aprendizaje Cambridge A2:** Seleccionar con precisión palabras funcionales que conectan oraciones y otorgan sentido gramatical en textos enciclopédicos.
- **Vocabulario Diana:** Conectores (because, although, if, when, while, after, before), Cuantificadores (some, any, many, much, every).
- **Gramática y Estructuras:** Relative Pronouns (who for people, which/that for objects/animals, where for places), Modal verbs (have to, need to, should, must), Subject-Verb agreement.
- **Módulo Interactivo en la Aplicación Web:** ⚡ Grammar Switch: Juego de ritmo rápido con selector de 3 opciones donde se analiza la regla de por qué "who" o "which" es la opción correcta.
- **Criterio de Logro y Evaluación Formativa:** 90%+ de acierto en ejercicios de 12 preguntas de gramática funcional de Part 6.

### 🗓️ Semana 7: Producción Escrita Abierta y Colocaciones (Letter & Story Craft)
- **Habilidad / Componente Central:** `Part 7 R&W (Foco Crítico - Fase 3)`
- **Falencia que Resuelve:** Bloqueo ante huecos sin opciones (open cloze), omisión de preposiciones comunes y verbos auxiliares.
- **Objetivos de Aprendizaje Cambridge A2:** Escribir una sola palabra faltante en cartas y notas informales reconociendo colocaciones fijas y estructuras gramaticales.
- **Vocabulario Diana:** Fórmulas epistolares (Dear..., Best wishes from..., Please send it back..., I hope you...), Expresiones de tiempo y frecuencia.
- **Gramática y Estructuras:** Preposiciones dependientes (good at, interested in, on the back, at the weekend), Verbos auxiliares (do/does/did, was/were, have/has/had).
- **Módulo Interactivo en la Aplicación Web:** ✉️ Open Cloze Letter Lab: Laboratorio de redacción donde el alumno escribe la palabra y recibe pistas morfológicas (ej. "¿Es un verbo o una preposición?").
- **Criterio de Logro y Evaluación Formativa:** Completar cartas de 8 huecos con al menos 6 palabras correctas en el primer intento.

### 🗓️ Semana 8: Comprensión Auditiva, Deletreo y Blindaje ante Distractores (Listening Pro)
- **Habilidad / Componente Central:** `Listening Parts 1, 2, 3 & 4`
- **Falencia que Resuelve:** Pérdida de puntos por deletreo lento de nombres y números, y caer en respuestas trampa en audios.
- **Objetivos de Aprendizaje Cambridge A2:** Registrar información auditiva en formularios en tiempo real y descartar opciones alternativas mencionadas en el audio.
- **Vocabulario Diana:** Abecedario fonético en inglés (A, E, I, O, U, G, J, H, Y), Números ordinales y cardinales, Días de la semana y meses.
- **Gramática y Estructuras:** Estructuras de descarte en audio: "I thought about X, but actually we chose Y".
- **Módulo Interactivo en la Aplicación Web:** 🎧 Audio Shield: Reproductor con velocidad ajustable, dictados de deletreo con teclado virtual y análisis guiado de distractores.
- **Criterio de Logro y Evaluación Formativa:** Escribir nombres y números dictados con 100% de precisión ortográfica y 80%+ en selección de imágenes.

### 🗓️ Semana 9: Maratón Simulador Integrado y Ruta de Refuerzo Personalizada
- **Habilidad / Componente Central:** `Full Cambridge Flyers Integration (R&W + Listening)`
- **Falencia que Resuelve:** Manejo del tiempo, fatiga cognitiva y consolidación de las 12 partes del examen.
- **Objetivos de Aprendizaje Cambridge A2:** Realizar un mock test completo cronometrado bajo condiciones reales de Cambridge A2 Flyers con retroalimentación instantánea.
- **Vocabulario Diana:** Integración completa del banco de vocabulario Flyers (Vocabulario de 5to Grado).
- **Gramática y Estructuras:** Integración total de tiempos verbales (Present Simple/Cont., Past Simple/Cont., Going to/Will, Present Perfect básico).
- **Módulo Interactivo en la Aplicación Web:** 🏆 Mock Exam Battle Arena: Examen interactivo completo con temporizador inteligente, barras de progreso y ruta de remediación personalizada por alumno.
- **Criterio de Logro y Evaluación Formativa:** Alcanzar una media de grupo superior a 58/71 en Reading & Writing y 20/25 en Listening (equivalente a 4-5 Escudos Cambridge).

### 🗓️ Semana 10: Consolidación, Gamificación Final y Generación de Portafolios
- **Habilidad / Componente Central:** `Mastery & Transition to KET A2/B1`
- **Falencia que Resuelve:** Afianzar la confianza del estudiante y proyectar competencias hacia el estándar KET (Key English Test).
- **Objetivos de Aprendizaje Cambridge A2:** Demostrar dominio integral de las 4 habilidades en retos gamificados y generar el informe final de progreso individual.
- **Vocabulario Diana:** Léxico de extensión A2+ y transición B1.
- **Gramática y Estructuras:** Revisión final de errores típicos y autoevaluación formativa.
- **Módulo Interactivo en la Aplicación Web:** 🎓 Flyers Hall of Fame: Dashboard de logros del estudiante con medallas, escudos Cambridge (1 a 5 escudos) y reporte descargable para padres.
- **Criterio de Logro y Evaluación Formativa:** 100% de los estudiantes completan su portafolio con incremento medible en relación al diagnóstico inicial.

---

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
