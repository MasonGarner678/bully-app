export type StudyContentMode = 'flashcards' | 'quiz' | 'guide' | 'custom';

/** Lightweight mastery for custom sets (session-backed, not an LMS). */
export type StudyMasteryLevel = 'not_started' | 'in_progress' | 'reviewed' | 'strong';

export type StudySubject =
  | 'biology'
  | 'chemistry'
  | 'finance'
  | 'history'
  | 'math'
  | 'psychology'
  | 'computer_science';

export interface FlashcardItem {
  front: string;
  back: string;
}

export interface QuizQuestion {
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation?: string;
}

export interface StudyGuideSection {
  heading: string;
  body: string;
}

export interface StudyContentSet {
  id: string;
  mode: Exclude<StudyContentMode, 'custom'>;
  title: string;
  subject: StudySubject;
  topic: string;
  summary: string;
  tags: string[];
  flashcards?: FlashcardItem[];
  quiz?: QuizQuestion[];
  guide?: StudyGuideSection[];
}

export interface CustomStudySet {
  id: string;
  mode: StudyContentMode;
  title: string;
  subject: StudySubject;
  topic: string;
  summary?: string;
  flashcards?: FlashcardItem[];
  quiz?: QuizQuestion[];
  guide?: StudyGuideSection[];
  createdAt: string;
  updatedAt: string;
  masteryLevel?: StudyMasteryLevel;
  lastStudiedAt?: string;
  /** Focus blocks completed for this set (local). */
  sessionCount?: number;
}

export const STUDY_SUBJECT_LABELS: Record<StudySubject, string> = {
  biology: 'Biology',
  chemistry: 'Chemistry',
  finance: 'Finance',
  history: 'History',
  math: 'Math',
  psychology: 'Psychology',
  computer_science: 'Computer Science',
};
