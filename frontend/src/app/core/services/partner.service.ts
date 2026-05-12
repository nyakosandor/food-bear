import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Partner } from '../models/models';

@Injectable({ providedIn: 'root' })
export class PartnerService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/partners';

  list() {
    return this.http.get<Partner[]>(this.base);
  }

  get(id: number) {
    return this.http.get<Partner>(`${this.base}/${id}`);
  }

  create(data: Omit<Partner, 'id'>) {
    return this.http.post<Partner>(this.base, data);
  }

  update(id: number, data: Partial<Omit<Partner, 'id'>>) {
    return this.http.put<Partner>(`${this.base}/${id}`, data);
  }

  remove(id: number) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
