import { Component, computed, input, output, signal } from '@angular/core';
import { ScoreFeedback, SessionAnswerRecord } from '../../../core/models/quiz.models';

@Component({
  selector: 'app-quiz-result',
  standalone: true,
  templateUrl: './quiz-result.component.html',
  styleUrl: './quiz-result.component.scss'
})
export class QuizResultComponent {
  readonly sectionTitle = input.required<string>();
  readonly feedback = input<ScoreFeedback | null>(null);
  readonly loadingFeedback = input<boolean>(false);
  readonly records = input.required<SessionAnswerRecord[]>();

  readonly retry = output<void>();
  readonly backToSections = output<void>();

  readonly mistakesExpanded = signal(false);

  readonly mistakes = computed(() =>
    this.records().filter((r) => !r.validation.correct)
  );

  readonly correctCount = computed(() =>
    this.records().filter((r) => r.validation.correct).length
  );

  readonly totalTraps = computed(() =>
    this.records().filter((r) => r.question.difficulty === 'TRAP').length
  );

  readonly trapsBeaten = computed(() =>
    this.records().filter(
      (r) => r.question.difficulty === 'TRAP' && r.validation.correct
    ).length
  );

  readonly toneClass = computed(() => {
    const tier = this.feedback()?.tier;
    if (tier === 'SANS_FAUTE_CAPA' || tier === 'EXPERT_ACPR') return 'tone--gold';
    if (tier === 'FORMULE_PROTECTRICE' || tier === 'FORMULE_ELARGIE') return 'tone--good';
    if (tier === 'REGLE_PROPORTIONNELLE') return 'tone--mid';
    return 'tone--low';
  });

  toggleMistakes(): void {
    this.mistakesExpanded.update((v) => !v);
  }

  correctLabelsFor(record: SessionAnswerRecord): string[] {
    const ids = new Set(record.validation.correctChoiceIds);
    return record.question.choices
      .filter((c) => ids.has(c.id))
      .map((c) => c.label);
  }

  formatPage(page: number, total: number): string {
    return `Page ${String(page).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  }
}
