import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

export type SuggestionStatus = 'PENDENTE' | 'APROVADA' | 'REJEITADA';

export interface ClassHealth {
  id: string;
  name: string;
  subject: string;
  studentCount: number;
  averageScore: number;
  attendance: number;
  studentsAtRisk: number;
}

export interface TopError {
  descriptor: string;
  description: string;
  errorRate: number;
  className: string;
}

export interface AiSuggestion {
  id: string;
  className: string;
  studentName: string | null;
  title: string;
  description: string;
  status: SuggestionStatus;
}

export interface TeacherDashboardData {
  teacherName: string;
  classes: ClassHealth[];
  topErrors: TopError[];
  suggestions: AiSuggestion[];
}

// Mock data until the backend endpoint is available.
@Injectable({ providedIn: 'root' })
export class TeacherDashboardService {
  load(): Observable<TeacherDashboardData> {
    return of({
      teacherName: 'Marina Souza',
      classes: [
        { id: 'c1', name: '9º Ano A', subject: 'Matemática', studentCount: 32, averageScore: 8.6, attendance: 0.96, studentsAtRisk: 1 },
        { id: 'c2', name: '9º Ano B', subject: 'Matemática', studentCount: 31, averageScore: 6.2, attendance: 0.84, studentsAtRisk: 10 },
        { id: 'c3', name: '8º Ano B', subject: 'Matemática', studentCount: 30, averageScore: 7.1, attendance: 0.91, studentsAtRisk: 3 },
      ],
      topErrors: [
        { descriptor: 'EF09MA06', description: 'Operações com expressões algébricas e fatoração', errorRate: 0.62, className: '9º Ano B' },
        { descriptor: 'EF09MA09', description: 'Resolução de equações do 2º grau', errorRate: 0.54, className: '9º Ano B' },
        { descriptor: 'EF08MA07', description: 'Sistemas de equações lineares', errorRate: 0.41, className: '8º Ano B' },
      ],
      suggestions: [
        { id: 's1', className: '9º Ano B', studentName: null, title: 'Aula de reforço em fatoração', description: 'Dois encontros curtos com exercícios graduados antes da próxima avaliação.', status: 'PENDENTE' },
        { id: 's2', className: '9º Ano B', studentName: 'Beatriz Nunes', title: 'Trilha individual: equações do 2º grau', description: 'Plano de 3 semanas com listas progressivas e monitoria semanal.', status: 'PENDENTE' },
        { id: 's3', className: '8º Ano B', studentName: null, title: 'Revisão de sistemas lineares', description: 'Atividade em duplas com situações-problema do cotidiano.', status: 'PENDENTE' },
      ],
    });
  }
}
