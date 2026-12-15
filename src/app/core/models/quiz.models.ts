export type QuestionType = 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE';
export type Difficulty = 'STANDARD' | 'TRAP';

export type ScoreTier =
  | 'BCT_ALERT'
  | 'PROVISOIRE_CONTINGENCE'
  | 'REGLE_PROPORTIONNELLE'
  | 'FORMULE_ELARGIE'
  | 'FORMULE_PROTECTRICE'
  | 'EXPERT_ACPR'
  | 'SANS_FAUTE_CAPA';

export interface SectionSummary {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  pdfTitle: string;
  pageCount: number;
  questionCount: number;
  sessionSize: number;
}

export interface QuizChoice {
  id: string;
  label: string;
}

export interface QuizQuestion {
  id: string;
  code: string;
  prompt: string;
  type: QuestionType;
  difficulty: Difficulty;
  subTheme: string;
  choices: QuizChoice[];
}

export interface QuizSession {
  section: {
    slug: string;
    title: string;
    pdfTitle: string;
    pageCount: number;
  };
  totalQuestions: number;
  questions: QuizQuestion[];
}

export interface SourceReference {
  pdfTitle: string;
  pdfPage: number;
  pdfPageCount: number;
  originRef: string;
  excerpt: string;
}

export interface AnswerValidationResult {
  questionId: string;
  correct: boolean;
  selectedChoiceIds: string[];
  correctChoiceIds: string[];
  explanation: string;
  trapNote: string | null;
  source: SourceReference;
}

export interface ScoreFeedback {
  score: number;
  total: number;
  percentage: number;
  tier: ScoreTier;
  badge: string;
  title: string;
  message: string;
}

export interface SessionAnswerRecord {
  questionNumber: number;
  question: QuizQuestion;
  validation: AnswerValidationResult;
}
