import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Food } from '../models/models';

@Injectable({ providedIn: 'root' })
export class FoodService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/foods';

  list(partnerId?: number) {
    let params = new HttpParams();
    if (partnerId) params = params.set('partnerId', partnerId);
    return this.http.get<Food[]>(this.base, { params });
  }

  get(id: number) {
    return this.http.get<Food>(`${this.base}/${id}`);
  }

  create(data: { name: string; photoUrl?: string; price: number; partnerId: number }) {
    return this.http.post<Food>(this.base, data);
  }

  update(id: number, data: Partial<{ name: string; photoUrl: string; price: number; partnerId: number }>) {
    return this.http.put<Food>(`${this.base}/${id}`, data);
  }

  remove(id: number) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
