import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';

export interface Descriptor {
  code: string;
  component: string;
  description: string;
}

export interface QuestionInput {
  descriptorCode: string;
  correctOption: string;
  statement: string | null;
}

export interface CreateExamPayload {
  classId: string;
  subjectId: string;
  title: string;
  description: string | null;
  appliedOn: string;
  questions: QuestionInput[];
}

export interface ExamSummary {
  id: string;
  title: string;
  appliedOn: string;
  questionCount: number;
  gradedStudents: number;
}

export interface ExamQuestion {
  id: string;
  position: number;
  descriptorCode: string;
  descriptorDescription: string | null;
  correctOption: string;
  statement: string | null;
}

export interface Exam {
  id: string;
  classId: string;
  subjectId: string;
  title: string;
  description: string | null;
  appliedOn: string;
  maxScore: number;
  hasAnswers: boolean;
  questions: ExamQuestion[];
}

export interface StudentAnswers {
  studentId: string;
  name: string;
  registrationNumber: string;
  answers: (string | null)[];
  score: number | null;
}

export interface StudentStatus {
  studentId: string;
  student: string;
  average: number | null;
  gradedExams: number;
  status: 'APROVADO' | 'RECUPERACAO' | 'REPROVADO' | 'SEM_NOTAS';
}

export interface ClassStatus {
  minAverage: number;
  students: StudentStatus[];
}

export interface AnswerGrid {
  examId: string;
  questionCount: number;
  minAverage: number;
  students: StudentAnswers[];
}

export interface DescriptorPerformance {
  code: string;
  description: string | null;
  questions: number;
  hits: number;
  attempts: number;
  mastery: number;
}

export interface QuestionPerformance {
  position: number;
  descriptorCode: string;
  correctOption: string;
  correct: number;
  graded: number;
  hitRate: number;
  optionCounts: Record<string, number>;
}

export interface ExamPerformance {
  examId: string;
  title: string;
  gradedStudents: number;
  averagePercentage: number;
  byDescriptor: DescriptorPerformance[];
  byQuestion: QuestionPerformance[];
}

export interface InsightsReport {
  summary: string;
  rootCauses: { descriptorCode: string; misconception: string }[];
  actionPlan: { action: string; priority: 'HIGH' | 'MEDIUM' | 'LOW'; timeframe: string }[];
  groups: { label: string; strategy: string }[] | null;
}

export interface Insights {
  id: string;
  examId: string;
  status: 'PENDING' | 'READY' | 'FAILED';
  model: string | null;
  error: string | null;
  generatedAt: string | null;
  validatedByTeacher: boolean;
  validatedAt: string | null;
  report: InsightsReport | null;
  groups: { label: string; descriptors: string[]; students: { id: string; name: string }[]; strategy: string | null }[];
}

@Injectable({ providedIn: 'root' })
export class ExamService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl.replace(/\/$/, '');
  private readonly url = `${this.base}/exams`;

  list(classId: string, subjectId: string): Observable<ExamSummary[]> {
    const params = new HttpParams().set('classId', classId).set('subjectId', subjectId);
    return this.http.get<ExamSummary[]>(this.url, { params });
  }

  get(id: string): Observable<Exam> {
    return this.http.get<Exam>(`${this.url}/${id}`);
  }

  create(payload: CreateExamPayload): Observable<Exam> {
    return this.http.post<Exam>(this.url, payload);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  answers(id: string): Observable<AnswerGrid> {
    return this.http.get<AnswerGrid>(`${this.url}/${id}/answers`);
  }

  saveAnswers(id: string, students: { studentId: string; answers: string[] }[]): Observable<AnswerGrid> {
    return this.http.put<AnswerGrid>(`${this.url}/${id}/answers`, { students });
  }

  performance(id: string): Observable<ExamPerformance> {
    return this.http.get<ExamPerformance>(`${this.url}/${id}/performance`);
  }

  descriptors(query: string): Observable<Descriptor[]> {
    return this.http.get<Descriptor[]>(`${this.base}/bncc/descriptors`, { params: { q: query } });
  }

  classStatus(classId: string, subjectId: string): Observable<ClassStatus> {
    const params = new HttpParams().set('classId', classId).set('subjectId', subjectId);
    return this.http.get<ClassStatus>(`${this.base}/teacher/student-status`, { params });
  }

  generateInsights(id: string): Observable<Insights> {
    return this.http.post<Insights>(`${this.url}/${id}/insights`, {});
  }

  insights(id: string): Observable<Insights> {
    return this.http.get<Insights>(`${this.url}/${id}/insights`);
  }

  validateInsights(id: string): Observable<Insights> {
    return this.http.put<Insights>(`${this.url}/${id}/insights/validate`, {});
  }
}
