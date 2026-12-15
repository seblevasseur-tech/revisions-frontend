import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SectionSummary } from '../../../core/models/quiz.models';
import { QuizApiService } from '../../../core/services/quiz-api.service';

@Component({
  selector: 'app-sections-list',
  standalone: true,
  templateUrl: './sections-list.component.html',
  styleUrl: './sections-list.component.scss'
})
export class SectionsListComponent implements OnInit {
  private readonly api = inject(QuizApiService);
  private readonly router = inject(Router);

  readonly sections = signal<SectionSummary[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly totalQuestions = computed(() =>
    this.sections().reduce((acc, s) => acc + s.questionCount, 0)
  );

  private readonly accentPalette = [
    '#0e7a5f',
    '#1d4ed8',
    '#7c3aed',
    '#b45309',
    '#0f766e',
    '#be185d'
  ];

  ngOnInit(): void {
    this.loadSections();
  }

  loadSections(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.listSections().subscribe({
      next: (data) => {
        this.sections.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les sections de révision. Vérifie ta connexion puis réessaie.');
        this.loading.set(false);
      }
    });
  }

  startSection(section: SectionSummary): void {
    this.router.navigate(['/quiz', section.slug]);
  }

  accentFor(index: number): string {
    return this.accentPalette[index % this.accentPalette.length];
  }

  padIndex(index: number): string {
    return String(index + 1).padStart(2, '0');
  }
}
