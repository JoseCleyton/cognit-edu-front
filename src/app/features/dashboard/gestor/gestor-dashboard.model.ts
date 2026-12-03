export type RiskLevel = 'CRITICO' | 'ALTO' | 'MODERADO';
export type RiskType = 'RETENCAO' | 'EVASAO';

export interface GestorKpis {
  totalSchools: number;
  totalStudents: number;
  networkAverage: number;
  networkAverageTrend: number;
  studentsAtRisk: number;
  criticalAlerts: number;
  teacherEngagement: number;
}

export interface RiskAlert {
  id: string;
  studentName: string;
  schoolName: string;
  className: string;
  type: RiskType;
  level: RiskLevel;
  probability: number;
  reason: string;
}

export interface HeatmapRow {
  label: string;
  scores: (number | null)[];
}

export interface Heatmap {
  columns: string[];
  rows: HeatmapRow[];
}

export interface TeacherEngagement {
  schoolName: string;
  activeTeachers: number;
  totalTeachers: number;
  assessmentsRegistered: number;
  aiSuggestionsValidated: number;
}

export interface GestorDashboardData {
  generatedAt?: string;
  kpis: GestorKpis;
  alerts: RiskAlert[];
  heatmap: Heatmap;
  engagement: TeacherEngagement[];
}
