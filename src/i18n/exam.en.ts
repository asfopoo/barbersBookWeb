import type { ExamCopy } from './exam'

const en: ExamCopy = {
  eyebrow: 'Texas · Class A Barber · written exam',
  lede: 'Practice questions written from Texas law and the state barber rules. After each answer you see why, and the words of the law it comes from. No sign-up.',

  strip: {
    scored: 'scored questions',
    minutes: 'minutes',
    toPass: 'to pass',
    passed: (year) => `of exams taken in fiscal year ${year} were passed`,
  },

  pick: {
    heading: 'Pick a round',
    quick: {
      name: 'Quick 10',
      body: (minutes) => `10 questions from both topics. About ${minutes} minutes at exam pace.`,
    },
    full: {
      name: 'Law round: 38 questions',
      body: (minutes) =>
        `13 on Licensing and Regulation and 25 on Infection Control, the number the real exam gives each topic. About ${minutes} minutes at exam pace.`,
    },
    missed: {
      name: (count) => `What I missed (${count})`,
      body: 'Only the questions you got wrong. Each one leaves the list when you get it right.',
    },
    start: 'Start',
    coverage:
      'These two topics are 38 of the 85 scored questions. Haircutting, shaving, hair color and the other topics come from textbooks and are not in this practice test.',
    loadFailed: 'The questions did not load. Check your connection and load the page again.',
  },

  question: {
    of: (n, total) => `Question ${n} of ${total}`,
    right: 'Correct.',
    wrong: 'Not that one.',
    answerIs: 'The answer:',
    why: 'Why',
    law: 'The law',
    lawWords: 'In the law’s words',
    official: 'Official text, in English',
    next: 'Next question',
    finish: 'See my score',
    leave: 'Leave this round',
  },

  result: {
    title: (right, total) => `You got ${right} of ${total}`,
    percent: (percent) => `That is ${percent}%. The real exam needs 70%.`,
    line: (total, line) => `For ${total} questions, 70% is ${line} right.`,
    caution: 'A score here does not tell you your exam score: the real exam has six more topics.',
    byTopic: 'By topic',
    ofTotal: (right, total) => `${right} of ${total}`,
    time: (took, pace, total) => `You took ${took} min. The exam allows about ${pace} min for ${total} questions.`,
    again: 'To read again',
    allRight: 'Nothing missed in this round.',
    answer: 'Answer:',
    practiceMissed: 'Practice what I missed',
    another: 'Another round',
  },

  app: {
    title: 'For after you pass',
    body: 'Barber’s Book is the app for barbers: log every cut, see what you earned and get an estimate of your taxes.',
  },

  topics: {
    lr: 'Licensing and Regulation',
    ic: 'Infection Control',
    hair: 'Hair and Scalp Care',
    cut: 'Haircutting and Hairstyling',
    color: 'Haircoloring',
    texture: 'Chemical Texture Services',
    nail: 'Nail and Skin Care',
    shave: 'Shaving',
  },

  facts: {
    onExam: {
      heading: 'What is on the Texas written exam',
      intro: 'The exam has 85 scored questions in eight topics. The counts come from the candidate bulletin of PSI, the company that gives the exam.',
      topic: 'Topic',
      count: 'Questions',
      here: 'In this practice test',
      hereWords: {
        yes: 'Yes',
        part: 'Yes: what comes from the rules',
        no: 'No: from textbooks',
      },
      note: 'Infection Control here covers cleaning and disinfecting, sanitary and safety procedures, and exposure incidents. Germs and skin diseases come from textbooks.',
    },
    how: {
      heading: 'How the exam works',
      lines: (f) => [
        'PSI gives the exam for the Texas Department of Licensing and Regulation (TDLR), at a test center or online with a proctor.',
        `${f.scored} questions count, and you have ${f.minutes} minutes for them. ${f.unscored} more questions do not count and add ${f.unscoredMinutes} minutes.`,
        `You need ${f.passPercent}% to pass. The exam is closed book.`,
        `The written exam costs $${f.fee} each time you take it.`,
        'You can take it in English, Spanish, Vietnamese, Korean or Simplified Chinese at no extra cost. You choose the language when you schedule.',
        `Your school tells TDLR when you reach ${f.hoursBefore} of the ${f.courseHours.toLocaleString('en-US')} course hours. Then you can take the written exam. You must pass it before the practical exam.`,
        'If you do not pass, you can take it again after 24 hours, and you pay the fee again.',
      ],
    },
    pass: {
      heading: 'How many pass',
      intro: 'TDLR counts every exam taken, so a person who takes it twice is counted twice.',
      year: 'Fiscal year',
      passed: 'Passed',
      taken: 'Taken',
      share: 'Share',
      note: 'A Texas fiscal year runs from September to August: 2026 is September 2025 to August 2026.',
    },
    from: {
      heading: 'Where these questions come from',
      paragraphs: [
        'We wrote every question from two public sources: Texas Occupations Code, Chapter 1603, and the state barber rules in Texas Administrative Code, Title 16, Chapter 83. Each answer shows the section it comes from and its words.',
        'These are not the questions on the real exam. Texas keeps those confidential, and we have never seen them.',
        'This is study help, not legal advice. Laws change: the rule on the state’s site is the one that counts.',
      ],
      readers: 'Licensed barbers read these questions before we posted them.',
      sourcesHeading: 'Sources',
      sources: {
        tdlrExam: 'TDLR: barber and cosmetology examinations',
        tdlrStats: 'TDLR: examination statistics, fiscal year 2026',
        bulletin: 'PSI: Barber License Examination, Candidate Information Bulletin',
        code: 'Texas Occupations Code, Chapter 1603',
        rules: 'TDLR: barbering and cosmetology laws and rules (16 TAC Chapter 83)',
      },
    },
  },

  notPartOf: 'Barber’s Book is not part of TDLR or PSI.',
}

export default en
