import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Courier, Order } from '../models/models';

@Injectable({ providedIn: 'root' })
export class CourierService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/couriers';

  list() {
    return this.http.get<Courier[]>(this.base);
  }

  get(id: number) {
    return this.http.get<Courier>(`${this.base}/${id}`);
  }

  orders(id: number) {
    return this.http.get<Order[]>(`${this.base}/${id}/orders`);
  }

  create(data: { name: string; capacity: number; isBusy?: boolean }) {
    return this.http.post<Courier>(this.base, data);
  }

  update(id: number, data: Partial<{ name: string; capacity: number; isBusy: boolean }>) {
    return this.http.put<Courier>(`${this.base}/${id}`, data);
  }

  setBusy(id: number, isBusy: boolean) {
    return this.http.patch<Courier>(`${this.base}/${id}/busy`, { isBusy });
  }

  remove(id: number) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
