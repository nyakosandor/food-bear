import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { AssignmentResult, DailyStats, Order, OrderStatus } from '../models/models';

export interface CreateOrderPayload {
  customerName: string;
  customerAddress: string;
  items: { foodId: number; quantity: number }[];
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/orders';

  list(filter?: { status?: OrderStatus; courierId?: number }) {
    let params = new HttpParams();
    if (filter?.status) params = params.set('status', filter.status);
    if (filter?.courierId) params = params.set('courierId', filter.courierId);
    return this.http.get<Order[]>(this.base, { params });
  }

  get(id: number) {
    return this.http.get<Order>(`${this.base}/${id}`);
  }

  create(payload: CreateOrderPayload) {
    return this.http.post<Order>(this.base, payload);
  }

  complete(id: number) {
    return this.http.patch<Order>(`${this.base}/${id}/complete`, {});
  }

  remove(id: number) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  assign() {
    return this.http.post<AssignmentResult>(`${this.base}/assign`, {});
  }

  dailyStats(date: string) {
    return this.http.get<DailyStats>(`${this.base}/stats/daily`, {
      params: new HttpParams().set('date', date),
    });
  }
}
