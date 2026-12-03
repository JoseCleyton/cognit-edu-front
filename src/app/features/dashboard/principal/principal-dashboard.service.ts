import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

export type RiskLevel = 'CRITICO' | 'ALTO' | 'MODERADO';

export interface ClassRanking {
  position: number;
  className: string;
  teacher: string;
  studentCount: number;
  averageScore: number;
  alertCount: number;
}

export interface StudentAlert {
  id: string;
  studentName: string;
  className: string;
  level: RiskLevel;
  probability: number;
  reason: string;
}

export interface HeatmapRow {
  label: string;
  scores: (number | null)[];
}

export interface TeacherUsage {
  teacher: string;
  lastAccess: string;
  assessmentsRegistered: number;
  suggestionsValidated: number;
  suggestionsPending: number;
}

export interface PrincipalDashboardData {
  schoolName: string;
  overallAverage: number;
  overallAverageTrend: number;
  studentsAtRisk: number;
  totalStudents: number;
  teacherEngagement: number;
  ranking: ClassRanking[];
  alerts: StudentAlert[];
  heatmapColumns: string[];
  heatmap: HeatmapRow[];
  teacherUsage: TeacherUsage[];
}

// Mock data until the backend endpoint is available.
@Injectable({ providedIn: 'root' })
export class PrincipalDashboardService {
  load(): Observable<PrincipalDashboardData> {
    return of({
      schoolName: 'Colégio Horizonte',
      overallAverage: 7.4,
      overallAverageTrend: 0.3,
      studentsAtRisk: 23,
      totalStudents: 412,
      teacherEngagement: 89,
      ranking: [
        { position: 1, className: '9º Ano A', teacher: 'Marina Souza', studentCount: 32, averageScore: 8.6, alertCount: 1 },
        { position: 2, className: '8º Ano B', teacher: 'Carlos Lima', studentCount: 30, averageScore: 8.1, alertCount: 2 },
        { position: 3, className: '7º Ano A', teacher: 'Paula Reis', studentCount: 34, averageScore: 7.5, alertCount: 4 },
        { position: 4, className: '6º Ano C', teacher: 'Renato Alves', studentCount: 29, averageScore: 6.8, alertCount: 6 },
        { position: 5, className: '9º Ano B', teacher: 'Julia Mota', studentCount: 31, averageScore: 6.2, alertCount: 10 },
      ],
      alerts: [
        { id: '1', studentName: 'Beatriz Nunes', className: '9º Ano B', level: 'CRITICO', probability: 0.87, reason: 'Média abaixo de 4,0 em 3 disciplinas' },
        { id: '2', studentName: 'Isabela Ramos', className: '6º Ano C', level: 'ALTO', probability: 0.69, reason: 'Frequência de 62% no último bimestre' },
        { id: '3', studentName: 'Thiago Pires', className: '9º Ano B', level: 'MODERADO', probability: 0.52, reason: 'Tendência de queda em Ciências' },
      ],
      heatmapColumns: ['Matemática', 'Português', 'Ciências', 'História', 'Geografia'],
      heatmap: [
        { label: '6º Ano C', scores: [5.8, 6.9, 7.0, 7.4, 7.2] },
        { label: '7º Ano A', scores: [6.9, 7.8, 7.5, 7.7, 7.6] },
        { label: '8º Ano B', scores: [7.9, 8.4, 8.0, 8.3, 8.2] },
        { label: '9º Ano A', scores: [8.5, 8.8, 8.6, 8.4, 8.7] },
        { label: '9º Ano B', scores: [5.4, 6.5, 6.1, 6.8, null] },
      ],
      teacherUsage: [
        { teacher: 'Marina Souza', lastAccess: 'Hoje', assessmentsRegistered: 18, suggestionsValidated: 9, suggestionsPending: 0 },
        { teacher: 'Carlos Lima', lastAccess: 'Ontem', assessmentsRegistered: 14, suggestionsValidated: 6, suggestionsPending: 2 },
        { teacher: 'Paula Reis', lastAccess: 'Há 3 dias', assessmentsRegistered: 9, suggestionsValidated: 2, suggestionsPending: 5 },
        { teacher: 'Julia Mota', lastAccess: 'Há 12 dias', assessmentsRegistered: 3, suggestionsValidated: 0, suggestionsPending: 8 },
      ],
    });
  }
}
