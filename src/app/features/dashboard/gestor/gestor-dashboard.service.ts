import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { GestorDashboardData } from './gestor-dashboard.model';

interface NetworkDashboardResponse {
  networkId: string;
  generatedAt: string;
  metrics: GestorDashboardData;
}

@Injectable({ providedIn: 'root' })
export class GestorDashboardService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/network/dashboard`;

  load(): Observable<GestorDashboardData> {
    return this.http.get<NetworkDashboardResponse>(this.url).pipe(map(toDashboard));
  }

  refresh(): Observable<GestorDashboardData> {
    return this.http.post<NetworkDashboardResponse>(`${this.url}/refresh`, null).pipe(map(toDashboard));
  }
}

function toDashboard(response: NetworkDashboardResponse): GestorDashboardData {
  return { ...response.metrics, generatedAt: response.generatedAt };
}
