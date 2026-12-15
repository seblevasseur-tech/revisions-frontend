import { Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  AnswerValidationResult,
  QuizChoice,
  QuizSession,
  ScoreFeedback,
  SessionAnswerRecord
} from '../../../core/models/quiz.models';
import { QuizApiService } from '../../../core/services/quiz-api.service';
import { QuizResultComponent } from './quiz-result.component';

@Component({
  selector: 'app-quiz-runner',
  standalone: true,
  imports: [QuizResultComponent],
  templateUrl: './quiz-runner.component.html',
  styleUrl: './quiz-runner.component.scss'
})
export class QuizRunnerComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(QuizApiService);

  @ViewChild('feedbackSection') feedbackSection?: ElementRef<HTMLElement>;

  readonly slug = signal<string>('');
  readonly session = signal<QuizSession | null>(null);
  readonly loadingSession = signal(true);
  readonly sessionError = signal<string | null>(null);

  readonly currentIndex = signal(0);
  readonly selectedChoiceIds = signal<string[]>([]);
  readonly validating = signal(false);
  readonly validationError = signal<string | null>(null);
  readonly currentValidation = signal<AnswerValidationResult | null>(null);

  readonly records = signal<SessionAnswerRecord[]>([]);
  readonly finished = signal(false);
  readonly loadingFeedback = signal(false);
  readonly finalFeedback = signal<ScoreFeedback | null>(null);

  readonly showExitConfirm = signal(false);

  readonly currentQuestion = computed(() => {
    const s = this.session();
    const idx = this.currentIndex();
    if (!s || idx < 0 || idx >= s.questions.length) {
      return null;
    }
    return s.questions[idx];
  });

  readonly totalQuestions = computed(() => this.session()?.totalQuestions ?? 0);

  readonly isLastQuestion = computed(() => {
    const total = this.totalQuestions();
    return total > 0 && this.currentIndex() === total - 1;
  });

  readonly progressPercent = computed(() => {
    const total = this.totalQuestions();
    if (total === 0) return 0;
    const completed = this.currentIndex() + (this.currentValidation() ? 1 : 0);
    return Math.round((completed / total) * 100);
  });

  readonly correctCount = computed(
    () => this.records().filter((r) => r.validation.correct).length
  );

  readonly canValidate = computed(
    () =>
      !this.validating() &&
      !this.currentValidation() &&
      this.selectedChoiceIds().length > 0
  );

  private readonly choiceLetters = ['A', 'B', 'C', 'D', 'E', 'F'];

  ngOnInit(): void {
    const slugParam = this.route.snapshot.paramMap.get('slug') ?? '';
    this.slug.set(slugParam);
    this.startNewSession();
  }

  startNewSession(): void {
    const sectionSlug = this.slug();
    if (!sectionSlug) {
      this.router.navigate(['/']);
      return;
    }

    this.loadingSession.set(true);
    this.sessionError.set(null);
    this.session.set(null);
    this.currentIndex.set(0);
    this.selectedChoiceIds.set([]);
    this.currentValidation.set(null);
    this.validationError.set(null);
    this.records.set([]);
    this.finished.set(false);
    this.finalFeedback.set(null);
    this.showExitConfirm.set(false);

    this.api.drawSession(sectionSlug, 20).subscribe({
      next: (data) => {
        this.session.set(data);
        this.loadingSession.set(false);
        window.scrollTo({ top: 0, behavior: 'instant' });
      },
      error: () => {
        this.sessionError.set('Impossible de démarrer la session pour cette section.');
        this.loadingSession.set(false);
      }
    });
  }

  toggleChoice(choice: QuizChoice): void {
    if (this.currentValidation() || this.validating()) {
      return;
    }
    const q = this.currentQuestion();
    if (!q) return;

    this.validationError.set(null);

    if (q.type === 'SINGLE_CHOICE') {
      this.selectedChoiceIds.set([choice.id]);
      return;
    }

    const current = this.selectedChoiceIds();
    if (current.includes(choice.id)) {
      this.selectedChoiceIds.set(current.filter((id) => id !== choice.id));
    } else {
      this.selectedChoiceIds.set([...current, choice.id]);
    }
  }

  isSelected(choiceId: string): boolean {
    return this.selectedChoiceIds().includes(choiceId);
  }

  choiceState(choiceId: string): 'idle' | 'selected' | 'correct' | 'wrong' | 'missed' | 'dimmed' {
    const validation = this.currentValidation();
    const selected = this.isSelected(choiceId);

    if (!validation) {
      return selected ? 'selected' : 'idle';
    }

    const isCorrectAnswer = validation.correctChoiceIds.includes(choiceId);
    if (isCorrectAnswer && selected) {
      return 'correct';
    }
    if (isCorrectAnswer && !selected) {
      return 'missed';
    }
    if (!isCorrectAnswer && selected) {
      return 'wrong';
    }
    return 'dimmed';
  }

  validateCurrent(): void {
    const q = this.currentQuestion();
    if (!q || !this.canValidate()) {
      return;
    }

    this.validating.set(true);
    this.validationError.set(null);

    this.api.validateAnswer(q.id, this.selectedChoiceIds()).subscribe({
      next: (result) => {
        this.currentValidation.set(result);
        this.records.update((list) => [
          ...list,
          {
            questionNumber: this.currentIndex() + 1,
            question: q,
            validation: result
          }
        ]);
        this.validating.set(false);
        setTimeout(() => {
          this.feedbackSection?.nativeElement.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest'
          });
        }, 60);
      },
      error: () => {
        this.validationError.set('Erreur lors de la validation. Réessaie.');
        this.validating.set(false);
      }
    });
  }

  nextStep(): void {
    if (!this.currentValidation()) {
      return;
    }

    if (this.isLastQuestion()) {
      this.finishSession();
      return;
    }

    this.currentIndex.update((i) => i + 1);
    this.selectedChoiceIds.set([]);
    this.currentValidation.set(null);
    this.validationError.set(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private finishSession(): void {
    const total = this.totalQuestions();
    const score = this.correctCount();
    this.finished.set(true);
    this.loadingFeedback.set(true);
    window.scrollTo({ top: 0, behavior: 'instant' });

    this.api.getScoreFeedback(score, total).subscribe({
      next: (feedback) => {
        this.finalFeedback.set(feedback);
        this.loadingFeedback.set(false);
      },
      error: () => {
        const percentage = total > 0 ? Math.round((score * 100) / total) : 0;
        this.finalFeedback.set({
          score,
          total,
          percentage,
          tier: percentage >= 60 ? 'FORMULE_ELARGIE' : 'REGLE_PROPORTIONNELLE',
          badge: `${score} / ${total}`,
          title: 'Session terminée !',
          message: 'Relance une série de 20 questions pour continuer à t’entraîner.'
        });
        this.loadingFeedback.set(false);
      }
    });
  }

  requestExit(): void {
    if (this.finished() || this.records().length === 0) {
      this.goHome();
      return;
    }
    this.showExitConfirm.set(true);
  }

  cancelExit(): void {
    this.showExitConfirm.set(false);
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  letterFor(index: number): string {
    return this.choiceLetters[index] ?? String(index + 1);
  }

  formatPage(page: number, total: number): string {
    return `Page ${String(page).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  }
}
