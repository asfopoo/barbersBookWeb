import type { ExamCopy } from './exam'

const es: ExamCopy = {
  eyebrow: 'Texas · Barbero Clase A · examen escrito',
  lede: 'Preguntas de práctica escritas a partir de la ley de Texas y las reglas estatales de barbería. Después de cada respuesta ves el porqué y lo que dice la ley. Sin registrarte.',

  strip: {
    scored: 'preguntas con puntaje',
    minutes: 'minutos',
    toPass: 'para aprobar',
    passed: (year) => `de los exámenes presentados en el año fiscal ${year} se aprobaron`,
  },

  pick: {
    heading: 'Elige una ronda',
    quick: {
      name: '10 rápidas',
      body: (minutes) => `10 preguntas de los dos temas. Unos ${minutes} minutos al ritmo del examen.`,
    },
    full: {
      name: 'Ronda de leyes: 38 preguntas',
      body: (minutes) =>
        `13 de Otorgamiento de licencias y reglamentación y 25 de Control de infecciones, las mismas que el examen real da a cada tema. Unos ${minutes} minutos al ritmo del examen.`,
    },
    missed: {
      name: (count) => `Las que fallé (${count})`,
      body: 'Solo las preguntas que contestaste mal. Cada una sale de la lista cuando la aciertas.',
    },
    start: 'Empezar',
    coverage:
      'Estos dos temas son 38 de las 85 preguntas con puntaje. Corte, rasurado, coloración y los demás temas salen de los libros de texto y no están en esta práctica.',
    loadFailed: 'Las preguntas no cargaron. Revisa tu conexión y vuelve a cargar la página.',
  },

  question: {
    of: (n, total) => `Pregunta ${n} de ${total}`,
    right: 'Correcto.',
    wrong: 'Esa no es.',
    answerIs: 'La respuesta:',
    why: 'Por qué',
    law: 'La ley',
    lawWords: 'Lo que dice la ley (traducción nuestra)',
    official: 'Texto oficial, en inglés',
    next: 'Siguiente pregunta',
    finish: 'Ver mi puntaje',
    leave: 'Salir de esta ronda',
  },

  result: {
    title: (right, total) => `Acertaste ${right} de ${total}`,
    percent: (percent) => `Eso es ${percent}%. El examen real pide 70%.`,
    line: (total, line) => `Para ${total} preguntas, el 70% son ${line} aciertos.`,
    caution: 'Este puntaje no te dice cómo te irá en el examen: el examen real tiene seis temas más.',
    byTopic: 'Por tema',
    ofTotal: (right, total) => `${right} de ${total}`,
    time: (took, pace, total) => `Tardaste ${took} min. El examen da unos ${pace} min para ${total} preguntas.`,
    again: 'Para repasar',
    allRight: 'No fallaste ninguna en esta ronda.',
    answer: 'Respuesta:',
    practiceMissed: 'Practicar las que fallé',
    another: 'Otra ronda',
  },

  app: {
    title: 'Para cuando apruebes',
    body: 'Barber’s Book es la app para barberos: anota cada corte, ve cuánto ganaste y recibe una estimación de tus impuestos.',
  },

  topics: {
    lr: 'Otorgamiento de licencias y reglamentación',
    ic: 'Control de infecciones',
    hair: 'Cuidado del cabello y del cuero cabelludo',
    cut: 'Corte de cabello y peluquería',
    color: 'Coloración',
    texture: 'Servicios de textura química',
    nail: 'Cuidado de las uñas y la piel',
    shave: 'Rasurado',
  },

  facts: {
    onExam: {
      heading: 'Qué entra en el examen escrito de Texas',
      intro: 'El examen tiene 85 preguntas con puntaje en ocho temas. Las cantidades vienen del boletín para candidatos de PSI, la empresa que da el examen.',
      topic: 'Tema',
      count: 'Preguntas',
      here: 'En esta práctica',
      hereWords: {
        yes: 'Sí',
        part: 'Sí: lo que sale de las reglas',
        no: 'No: sale de los libros de texto',
      },
      note: 'Aquí, Control de infecciones cubre limpieza y desinfección, procedimientos sanitarios y de seguridad, e incidentes de exposición. Los patógenos y las enfermedades de la piel salen de los libros de texto.',
    },
    how: {
      heading: 'Cómo es el examen',
      lines: (f) => [
        'PSI da el examen para el Departamento de Licencias y Regulación de Texas (TDLR), en un centro de exámenes o en línea con supervisión.',
        `${f.scored} preguntas cuentan y tienes ${f.minutes} minutos para ellas. Otras ${f.unscored} preguntas no cuentan y suman ${f.unscoredMinutes} minutos.`,
        `Necesitas ${f.passPercent}% para aprobar. Es a libro cerrado.`,
        `El examen escrito cuesta $${f.fee} cada vez que lo presentas.`,
        'Puedes presentarlo en inglés, español, vietnamita, coreano o chino simplificado sin costo adicional. Eliges el idioma al programar tu cita.',
        `Tu escuela avisa al TDLR cuando llegas a ${f.hoursBefore} de las ${f.courseHours.toLocaleString('en-US')} horas del curso. Entonces puedes presentar el examen escrito. Debes aprobarlo antes del examen práctico.`,
        'Si no apruebas, puedes volver a presentarlo después de 24 horas y pagas la cuota otra vez.',
      ],
    },
    pass: {
      heading: 'Cuántos aprueban',
      intro: 'El TDLR cuenta cada examen presentado, así que una persona que lo presenta dos veces cuenta dos veces.',
      year: 'Año fiscal',
      passed: 'Aprobados',
      taken: 'Presentados',
      share: 'Porcentaje',
      note: 'El año fiscal de Texas va de septiembre a agosto: 2026 es de septiembre de 2025 a agosto de 2026.',
    },
    from: {
      heading: 'De dónde salen estas preguntas',
      paragraphs: [
        'Escribimos cada pregunta a partir de dos fuentes públicas: el Código de Ocupaciones de Texas, capítulo 1603, y las reglas estatales de barbería del Código Administrativo de Texas, título 16, capítulo 83. Cada respuesta muestra la sección de donde sale y lo que dice.',
        'No son las preguntas del examen real. Texas las mantiene confidenciales y nunca las hemos visto.',
        'Esto es ayuda para estudiar, no asesoría legal. Las leyes cambian: la regla que cuenta es la del sitio del estado, y el texto oficial está en inglés.',
      ],
      readers: 'Barberos con licencia leyeron estas preguntas antes de publicarlas.',
      sourcesHeading: 'Fuentes',
      sources: {
        tdlrExam: 'TDLR: exámenes de barbería y cosmetología (en inglés)',
        tdlrStats: 'TDLR: estadísticas de exámenes, año fiscal 2026 (en inglés)',
        bulletin: 'PSI: boletín informativo para el candidato (en inglés)',
        code: 'Código de Ocupaciones de Texas, capítulo 1603 (en inglés)',
        rules: 'TDLR: leyes y reglas de barbería y cosmetología, 16 TAC capítulo 83 (en inglés)',
      },
    },
  },

  notPartOf: 'Barber’s Book no es parte del TDLR ni de PSI.',
}

export default es
