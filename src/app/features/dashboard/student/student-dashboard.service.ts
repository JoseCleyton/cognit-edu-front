import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';

export interface SubjectGrade {
  subject: string;
  average: number;
  previousAverage: number;
}

export interface LearningStep {
  id: string;
  title: string;
  type: 'VIDEO' | 'LEITURA' | 'DESAFIO';
  url: string;
  descriptor: string;
  done: boolean;
}

export interface UpcomingAssessment {
  subject: string;
  title: string;
  date: string;
}

export interface AlunoDashboardData {
  studentName: string;
  className: string;
  minAverage: number;
  overallAverage: number;
  attendance: number;
  grades: SubjectGrade[];
  trail: LearningStep[];
  upcoming: UpcomingAssessment[];
}

@Injectable({ providedIn: 'root' })
export class AlunoDashboardService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl.replace(/\/$/, '')}/student/me`;

  load(): Observable<AlunoDashboardData> {
    return this.http.get<AlunoDashboardData>(this.url);
  }

  refreshTrail(): Observable<AlunoDashboardData> {
    return this.http.post<AlunoDashboardData>(`${this.url}/trail/refresh`, {});
  }

  markStep(id: string, done: boolean): Observable<void> {
    return this.http.put<void>(`${this.url}/trail/${id}`, { done });
  }
}
