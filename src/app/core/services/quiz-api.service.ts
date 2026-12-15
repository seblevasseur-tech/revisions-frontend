import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AnswerValidationResult,
  QuizSession,
  ScoreFeedback,
  SectionSummary
} from '../models/quiz.models';

@Injectable({ providedIn: 'root' })
export class QuizApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api';

  listSections(): Observable<SectionSummary[]> {
    return this.http.get<SectionSummary[]>(`${this.baseUrl}/sections`);
  }

  drawSession(slug: string, size = 20): Observable<QuizSession> {
    const params = new HttpParams().set('size', String(size));
    return this.http.get<QuizSession>(
      `${this.baseUrl}/sections/${encodeURIComponent(slug)}/session`,
      { params }
    );
  }

  validateAnswer(
    questionId: string,
    selectedChoiceIds: string[]
  ): Observable<AnswerValidationResult> {
    return this.http.post<AnswerValidationResult>(
      `${this.baseUrl}/questions/${encodeURIComponent(questionId)}/validate`,
      { selectedChoiceIds }
    );
  }

  getScoreFeedback(score: number, total: number): Observable<ScoreFeedback> {
    const params = new HttpParams()
      .set('score', String(score))
      .set('total', String(total));
    return this.http.get<ScoreFeedback>(`${this.baseUrl}/quiz/feedback`, {
      params
    });
  }
}
