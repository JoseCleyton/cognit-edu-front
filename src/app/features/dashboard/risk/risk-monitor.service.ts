import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';

export interface RiskAlert {
  studentId: string;
  student: string;
  classId: string;
  className: string;
  type: 'RETENCAO' | 'EVASAO';
  level: 'CRITICO' | 'ALTO' | 'MODERADO';
  probability: number;
  reason: string;
}

export interface RiskMonitor {
  studentsAtRisk: number;
  critical: number;
  alerts: RiskAlert[];
}

@Injectable({ providedIn: 'root' })
export class RiskMonitorService {
  private readonly http = inject(HttpClient);

  load(): Observable<RiskMonitor> {
    return this.http.get<RiskMonitor>(`${environment.apiUrl}/teacher/risk-monitor`);
  }
}
