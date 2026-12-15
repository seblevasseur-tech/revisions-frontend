import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/sections/ui/sections-list.component').then(
        (m) => m.SectionsListComponent
      )
  },
  {
    path: 'quiz/:slug',
    loadComponent: () =>
      import('./features/quiz/ui/quiz-runner.component').then(
        (m) => m.QuizRunnerComponent
      )
  },
  {
    path: '**',
    redirectTo: ''
  }
];
