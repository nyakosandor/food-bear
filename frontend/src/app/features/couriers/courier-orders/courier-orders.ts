import { Component, OnInit, inject, input, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Courier, Order } from '../../../core/models/models';
import { CourierService } from '../../../core/services/courier.service';
import { OrderService } from '../../../core/services/order.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-courier-orders',
  imports: [
    CurrencyPipe,
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatChipsModule,
    MatCardModule,
    MatDividerModule,
  ],
  template: `
    <section class="page">
      <header class="page-header">
        <h1>
          @if (courier(); as c) {
            Courier #{{ c.id }} — {{ c.name }}
          } @else {
            Courier
          }
        </h1>
        @if (courier(); as c) {
          @if (c.isBusy) {
            <mat-chip class="busy">Busy</mat-chip>
          } @else {
            <mat-chip class="free">Free</mat-chip>
          }
        }
      </header>

      @if (activeOrders().length === 0) {
        <mat-card class="empty-state section-block" appearance="outlined">
          <mat-card-content>
            <mat-icon>assignment_turned_in</mat-icon>
            <p>No active assigned orders.</p>
            <p class="muted">Assign pending orders from the Assignment page.</p>
          </mat-card-content>
        </mat-card>
      } @else {
        <mat-card class="section-block" appearance="outlined">
          <mat-card-header>
            <mat-card-title>Currently assigned</mat-card-title>
            <mat-card-subtitle>{{ activeOrders().length }} order(s)</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <div class="cards">
              @for (order of activeOrders(); track order.id) {
                <mat-card>
                  <mat-card-content>
                    <h3>Order #{{ order.id }}</h3>
                    <p><strong>Customer:</strong> {{ order.customerName }}</p>
                    <p><strong>Address:</strong> {{ order.customerAddress }}</p>
                    <p><strong>Ordered at:</strong> {{ order.orderedAt | date: 'short' }}</p>
                    <p><strong>Total:</strong> {{ orderTotal(order) | currency: 'HUF' }}</p>
                    <ul class="items">
                      @for (item of order.items; track item.id) {
                        <li>{{ item.quantity }} × {{ item.food?.name }}</li>
                      }
                    </ul>
                  </mat-card-content>
                  <mat-card-actions align="end">
                    <button
                      mat-flat-button
                      color="primary"
                      [disabled]="!auth.isLoggedIn()"
                      [matTooltip]="auth.isLoggedIn() ? 'Mark as delivered' : 'Login required'"
                      (click)="markDelivered(order)"
                    >
                      <mat-icon>check_circle</mat-icon>
                      Mark delivered
                    </button>
                  </mat-card-actions>
                </mat-card>
              }
            </div>
          </mat-card-content>
        </mat-card>
      }

      @if (deliveredOrders().length > 0) {
        <mat-divider class="section-divider"></mat-divider>
        <mat-card class="section-block" appearance="outlined">
          <mat-card-header>
            <mat-card-title>Recently delivered</mat-card-title>
            <mat-card-subtitle>{{ deliveredOrders().length }} order(s)</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <div class="cards">
              @for (order of deliveredOrders(); track order.id) {
                <mat-card class="delivered">
                  <mat-card-content>
                    <h3>Order #{{ order.id }}</h3>
                    <p><strong>Customer:</strong> {{ order.customerName }}</p>
                    <p><strong>Delivered at:</strong> {{ order.deliveredAt | date: 'short' }}</p>
                    <p><strong>Total:</strong> {{ orderTotal(order) | currency: 'HUF' }}</p>
                  </mat-card-content>
                </mat-card>
              }
            </div>
          </mat-card-content>
        </mat-card>
      }
    </section>
  `,
  styles: [
    `
      .section-block {
        margin-bottom: 0;
      }
      .section-divider {
        margin: var(--section-gap, 20px) 0;
      }
      .cards {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
        gap: 16px;
        margin-bottom: 24px;
      }
      .items {
        margin: 8px 0 0;
        padding-left: 18px;
      }
      mat-chip.busy {
        background-color: #ffcdd2;
        color: #b71c1c;
      }
      mat-chip.free {
        background-color: #c8e6c9;
        color: #1b5e20;
      }
      .delivered {
        opacity: 0.75;
      }
    `,
  ],
})
export class CourierOrdersComponent implements OnInit {
  private readonly courierApi = inject(CourierService);
  private readonly orderApi = inject(OrderService);
  private readonly snack = inject(MatSnackBar);
  protected readonly auth = inject(AuthService);

  readonly id = input.required<string>();

  protected readonly courier = signal<Courier | null>(null);
  protected readonly orders = signal<Order[]>([]);

  protected readonly activeOrders = () =>
    this.orders().filter((o) => o.status !== 'DELIVERED');
  protected readonly deliveredOrders = () =>
    this.orders().filter((o) => o.status === 'DELIVERED');

  ngOnInit(): void {
    this.refresh();
  }

  protected orderTotal(order: Order): number {
    return order.items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
  }

  private refresh(): void {
    const courierId = Number(this.id());
    this.courierApi.get(courierId).subscribe((c) => this.courier.set(c));
    this.courierApi.orders(courierId).subscribe((o) => this.orders.set(o));
  }

  markDelivered(order: Order): void {
    this.orderApi.complete(order.id).subscribe({
      next: () => {
        this.snack.open(`Order #${order.id} marked delivered`, 'Dismiss', { duration: 2500 });
        this.refresh();
      },
      error: () => this.snack.open('Failed to update order', 'Dismiss', { duration: 3000 }),
    });
  }
}
