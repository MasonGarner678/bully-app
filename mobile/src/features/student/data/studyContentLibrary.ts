import type { StudyContentSet } from '@/features/student/types/studyContent';

export const STUDY_CONTENT_LIBRARY: StudyContentSet[] = [
  {
    id: 'bio-cells-flash',
    mode: 'flashcards',
    title: 'Biology Cells Core',
    subject: 'biology',
    topic: 'Cells',
    summary: 'Cell theory, organelles, and transport basics.',
    tags: ['biology', 'cells', 'organelles'],
    flashcards: [
      { front: 'Mitochondria', back: 'Produces ATP via cellular respiration.' },
      { front: 'Ribosome', back: 'Site of protein synthesis.' },
      { front: 'Diffusion', back: 'Passive movement from high to low concentration.' },
      { front: 'Osmosis', back: 'Water diffusion across a semipermeable membrane.' },
    ],
  },
  {
    id: 'chem-bonding-quiz',
    mode: 'quiz',
    title: 'Chemistry Bonding Quiz',
    subject: 'chemistry',
    topic: 'Bonding',
    summary: 'Covalent vs ionic and polarity checks.',
    tags: ['chemistry', 'bonding'],
    quiz: [
      {
        prompt: 'What type of bond shares electrons?',
        choices: ['Ionic', 'Covalent', 'Metallic', 'Hydrogen'],
        correctIndex: 1,
      },
      {
        prompt: 'NaCl is primarily what bond type?',
        choices: ['Covalent', 'Ionic', 'Hydrogen', 'Peptide'],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'finance-101-guide',
    mode: 'guide',
    title: 'Finance 101 Study Guide',
    subject: 'finance',
    topic: 'Personal Finance',
    summary: 'Budgeting, emergency funds, and debt basics.',
    tags: ['finance', 'budgeting'],
    guide: [
      { heading: 'Budget Rule', body: 'Start with fixed costs, then allocate variable spending caps.' },
      { heading: 'Emergency Fund', body: 'Target 3–6 months of essential expenses.' },
      { heading: 'Debt Priority', body: 'High-interest debt first while maintaining minimums on others.' },
    ],
  },
  {
    id: 'us-history-quiz',
    mode: 'quiz',
    title: 'U.S. History Fundamentals',
    subject: 'history',
    topic: 'U.S. History',
    summary: 'Founding to civil war milestones.',
    tags: ['history', 'us history'],
    quiz: [
      {
        prompt: 'Which year was the U.S. Constitution ratified?',
        choices: ['1776', '1787', '1788', '1791'],
        correctIndex: 2,
      },
      {
        prompt: 'The Emancipation Proclamation was issued by?',
        choices: ['Washington', 'Jefferson', 'Lincoln', 'Roosevelt'],
        correctIndex: 2,
      },
    ],
  },
  {
    id: 'algebra-flash',
    mode: 'flashcards',
    title: 'Algebra Equations',
    subject: 'math',
    topic: 'Algebra',
    summary: 'Linear equations, exponents, factoring.',
    tags: ['math', 'algebra'],
    flashcards: [
      { front: 'Slope formula', back: '(y2 - y1) / (x2 - x1)' },
      { front: 'Quadratic formula', back: 'x = (-b ± sqrt(b^2 - 4ac)) / 2a' },
      { front: 'Exponent rule', back: 'a^m * a^n = a^(m+n)' },
    ],
  },
  {
    id: 'psych-memory-guide',
    mode: 'guide',
    title: 'Psychology Memory Guide',
    subject: 'psychology',
    topic: 'Memory Systems',
    summary: 'Encoding, storage, retrieval and bias.',
    tags: ['psychology', 'memory'],
    guide: [
      { heading: 'Working Memory', body: 'Short-term processing space with limited capacity.' },
      { heading: 'Long-term Memory', body: 'Durable storage: episodic, semantic, procedural.' },
      { heading: 'Retrieval Cues', body: 'Context and state cues improve recall performance.' },
    ],
  },
  {
    id: 'cs-structures-flash',
    mode: 'flashcards',
    title: 'Computer Science Structures',
    subject: 'computer_science',
    topic: 'Data Structures',
    summary: 'Core structures and their tradeoffs.',
    tags: ['cs', 'data structures'],
    flashcards: [
      { front: 'Array', back: 'Contiguous memory; O(1) random access.' },
      { front: 'Linked list', back: 'Node chain; O(1) insert with reference.' },
      { front: 'Hash table', back: 'Average O(1) lookup via key hashing.' },
      { front: 'Binary search tree', back: 'Ordered nodes; average O(log n) operations.' },
    ],
  },
];

