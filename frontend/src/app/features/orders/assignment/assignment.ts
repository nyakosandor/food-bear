import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Courier, Order } from '../../../core/models/models';
import { OrderService } from '../../../core/services/order.service';
import { CourierService } from '../../../core/services/courier.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-assignment',
  imports: [
    RouterLink,
    CurrencyPipe,
    DatePipe,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatChipsModule,
    MatTooltipModule,
    MatDividerModule,
  ],
  template: `
    <section class="page">
      <header class="page-header">
        <h1>Order assignment</h1>
        <button
          mat-flat-button
          color="primary"
          [disabled]="!auth.isLoggedIn() || running()"
          [matTooltip]="auth.isLoggedIn() ? '' : 'Login required'"
          (click)="assign()"
        >
          <mat-icon>playlist_play</mat-icon>
          Assign pending orders
        </button>
      </header>

      @if (warningMessage()) {
        <mat-card class="warning" appearance="outlined">
          <mat-card-content>
            <mat-icon>warning</mat-icon>
            <span>{{ warningMessage() }}</span>
          </mat-card-content>
        </mat-card>
      }

      <mat-card appearance="outlined" class="section-card">
        <mat-card-header>
          <mat-card-title>Pending orders</mat-card-title>
          <mat-card-subtitle>{{ pendingOrders().length }} waiting for a courier</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          @if (pendingOrders().length === 0) {
            <p class="muted">No pending orders.</p>
          } @else {
            <div class="cards">
              @for (o of pendingOrders(); track o.id) {
                <mat-card>
                  <mat-card-content>
                    <h3>Order #{{ o.id }}</h3>
                    <p><strong>{{ o.customerName }}</strong></p>
                    <p class="muted">{{ o.customerAddress }}</p>
                    <p class="muted">{{ o.orderedAt | date: 'short' }}</p>
                    <p>Total: {{ total(o) | currency: 'HUF' }}</p>
                  </mat-card-content>
                </mat-card>
              }
            </div>
          }
        </mat-card-content>
      </mat-card>

      <mat-divider class="section-divider"></mat-divider>

      <mat-card appearance="outlined" class="section-card">
        <mat-card-header>
          <mat-card-title>Couriers</mat-card-title>
          <mat-card-subtitle>Capacity and current load</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          @if (couriers().length === 0) {
            <p class="muted">No couriers.</p>
          } @else {
            <div class="cards">
              @for (c of couriers(); track c.id) {
                <mat-card>
                  <mat-card-content>
                    <div class="courier-header">
                      <h3>{{ c.name }}</h3>
                      @if (c.isBusy) {
                        <mat-chip class="busy">Busy</mat-chip>
                      } @else {
                        <mat-chip class="free">Free</mat-chip>
                      }
                    </div>
                    <p class="muted">Capacity: {{ c.capacity }}</p>
                    @let ownOrders = ordersForCourier(c.id);
                    @if (ownOrders.length === 0) {
                      <p class="muted">No active orders.</p>
                    } @else {
                      <ul class="orders-list">
                        @for (o of ownOrders; track o.id) {
                          <li>
                            Order #{{ o.id }} — {{ o.customerName }}
                            ({{ total(o) | currency: 'HUF' }})
                          </li>
                        }
                      </ul>
                    }
                    <a mat-stroked-button [routerLink]="['/couriers', c.id, 'orders']">
                      View details
                    </a>
                  </mat-card-content>
                </mat-card>
              }
            </div>
          }
        </mat-card-content>
      </mat-card>
    </section>
  `,
  styles: [
    `
      .section-card {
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
      .courier-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .courier-header h3 {
        margin: 0;
      }
      .muted {
        color: rgba(0, 0, 0, 0.6);
      }
      .orders-list {
        margin: 8px 0;
        padding-left: 18px;
      }
      .warning {
        background: #fff3e0;
        margin-bottom: 16px;
        mat-card-content {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #e65100;
        }
      }
      mat-chip.busy {
        background-color: #ffcdd2;
        color: #b71c1c;
      }
      mat-chip.free {
        background-color: #c8e6c9;
        color: #1b5e20;
      }
    `,
  ],
})
export class AssignmentComponent implements OnInit {
  private readonly orderApi = inject(OrderService);
  private readonly courierApi = inject(CourierService);
  private readonly snack = inject(MatSnackBar);
  protected readonly auth = inject(AuthService);

  protected readonly orders = signal<Order[]>([]);
  protected readonly couriers = signal<Courier[]>([]);
  protected readonly warningMessage = signal<string | null>(null);
  protected readonly running = signal(false);

  protected readonly pendingOrders = computed(() =>
    this.orders().filter((o) => o.status === 'PENDING'),
  );

  ngOnInit(): void {
    this.refresh();
  }

  protected refresh(): void {
    this.orderApi.list().subscribe((o) => this.orders.set(o));
    this.courierApi.list().subscribe((c) => this.couriers.set(c));
  }

  protected total(o: Order): number {
    return o.items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
  }

  protected ordersForCourier(courierId: number): Order[] {
    return this.orders().filter(
      (o) => o.courierId === courierId && o.status !== 'DELIVERED',
    );
  }

  assign(): void {
    this.running.set(true);
    this.warningMessage.set(null);
    this.orderApi.assign().subscribe({
      next: (result) => {
        this.running.set(false);
        if (result.message) {
          this.warningMessage.set(result.message);
        }
        const assignedCount = result.assigned.length;
        const unassignedCount = result.unassigned.length;
        if (unassignedCount > 0) {
          this.snack.open(
            `Assigned ${assignedCount} order(s); ${unassignedCount} could not be assigned.`,
            'Dismiss',
            { duration: 4000 },
          );
        } else if (assignedCount > 0) {
          this.snack.open(`Assigned ${assignedCount} order(s).`, 'Dismiss', { duration: 2500 });
        } else {
          this.snack.open('No pending orders to assign.', 'Dismiss', { duration: 2500 });
        }
        this.refresh();
      },
      error: () => {
        this.running.set(false);
        this.snack.open('Assignment failed', 'Dismiss', { duration: 3000 });
      },
    });
  }
}
