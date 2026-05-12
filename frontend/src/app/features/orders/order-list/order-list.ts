import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatCardModule } from '@angular/material/card';
import { Order, OrderStatus } from '../../../core/models/models';
import { OrderService } from '../../../core/services/order.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-order-list',
  imports: [
    RouterLink,
    CurrencyPipe,
    DatePipe,
    FormsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatChipsModule,
    MatFormFieldModule,
    MatSelectModule,
    MatCardModule,
  ],
  template: `
    <section class="page">
      <header class="page-header">
        <h1>Orders</h1>
        <div class="header-actions">
          <mat-form-field appearance="outline" class="filter">
            <mat-label>Status</mat-label>
            <mat-select [(value)]="statusFilter" (selectionChange)="refresh()">
              <mat-option [value]="''">All</mat-option>
              <mat-option value="PENDING">Pending</mat-option>
              <mat-option value="ASSIGNED">Assigned</mat-option>
              <mat-option value="DELIVERED">Delivered</mat-option>
            </mat-select>
          </mat-form-field>
          <a
            mat-flat-button
            color="primary"
            routerLink="/orders/new"
            [disabled]="!auth.isLoggedIn()"
            [matTooltip]="auth.isLoggedIn() ? '' : 'Login required'"
          >
            <mat-icon>add</mat-icon>
            New order
          </a>
        </div>
      </header>

      @if (orders().length === 0) {
        <mat-card class="empty-state" appearance="outlined">
          <mat-card-content>
            <mat-icon>receipt_long</mat-icon>
            <p>No orders.</p>
            <p class="muted">Create one from <strong>New order</strong> (login required).</p>
          </mat-card-content>
        </mat-card>
      } @else {
        <mat-card class="data-table-card" appearance="outlined">
          <table mat-table [dataSource]="orders()" class="full-width">
          <ng-container matColumnDef="id">
            <th mat-header-cell *matHeaderCellDef>#</th>
            <td mat-cell *matCellDef="let o">{{ o.id }}</td>
          </ng-container>
          <ng-container matColumnDef="customer">
            <th mat-header-cell *matHeaderCellDef>Customer</th>
            <td mat-cell *matCellDef="let o">
              <div>{{ o.customerName }}</div>
              <div class="muted">{{ o.customerAddress }}</div>
            </td>
          </ng-container>
          <ng-container matColumnDef="orderedAt">
            <th mat-header-cell *matHeaderCellDef>Ordered at</th>
            <td mat-cell *matCellDef="let o">{{ o.orderedAt | date: 'short' }}</td>
          </ng-container>
          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let o">
              <mat-chip [class]="o.status.toLowerCase()">{{ o.status }}</mat-chip>
            </td>
          </ng-container>
          <ng-container matColumnDef="courier">
            <th mat-header-cell *matHeaderCellDef>Courier</th>
            <td mat-cell *matCellDef="let o">{{ o.courier?.name || '—' }}</td>
          </ng-container>
          <ng-container matColumnDef="total">
            <th mat-header-cell *matHeaderCellDef>Total</th>
            <td mat-cell *matCellDef="let o">{{ total(o) | currency: 'HUF' }}</td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef class="actions-col">Actions</th>
            <td mat-cell *matCellDef="let o" class="actions-col">
              @if (o.status !== 'DELIVERED') {
                <button
                  mat-icon-button
                  [disabled]="!auth.isLoggedIn()"
                  [matTooltip]="auth.isLoggedIn() ? 'Mark delivered' : 'Login required'"
                  (click)="complete(o)"
                >
                  <mat-icon>check_circle</mat-icon>
                </button>
              }
              <button
                mat-icon-button
                [disabled]="!auth.isLoggedIn()"
                [matTooltip]="auth.isLoggedIn() ? 'Delete' : 'Login required'"
                (click)="remove(o)"
              >
                <mat-icon>delete</mat-icon>
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>
        </table>
        </mat-card>
      }
    </section>
  `,
  styles: [
    `
      .header-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        align-items: center;
      }
      .filter {
        width: 180px;
      }
      .actions-col {
        width: 130px;
        text-align: right;
      }
      tr.mat-mdc-row:hover {
        background-color: rgba(0, 0, 0, 0.02);
      }
      .muted {
        color: rgba(0, 0, 0, 0.6);
        font-size: 0.85rem;
      }
      mat-chip.pending {
        background-color: #fff9c4;
        color: #827717;
      }
      mat-chip.assigned {
        background-color: #bbdefb;
        color: #0d47a1;
      }
      mat-chip.delivered {
        background-color: #c8e6c9;
        color: #1b5e20;
      }
    `,
  ],
})
export class OrderListComponent implements OnInit {
  private readonly api = inject(OrderService);
  private readonly snack = inject(MatSnackBar);
  protected readonly auth = inject(AuthService);

  protected readonly orders = signal<Order[]>([]);
  protected statusFilter: '' | OrderStatus = '';
  protected readonly columns = ['id', 'customer', 'orderedAt', 'status', 'courier', 'total', 'actions'];

  ngOnInit(): void {
    this.refresh();
  }

  protected refresh(): void {
    this.api
      .list(this.statusFilter ? { status: this.statusFilter } : undefined)
      .subscribe((data) => this.orders.set(data));
  }

  protected total(o: Order): number {
    return o.items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
  }

  complete(o: Order): void {
    this.api.complete(o.id).subscribe({
      next: () => {
        this.snack.open(`Order #${o.id} marked delivered`, 'Dismiss', { duration: 2500 });
        this.refresh();
      },
      error: () => this.snack.open('Failed to update order', 'Dismiss', { duration: 3000 }),
    });
  }

  remove(o: Order): void {
    if (!confirm(`Delete order #${o.id}?`)) return;
    this.api.remove(o.id).subscribe({
      next: () => {
        this.snack.open('Order deleted', 'Dismiss', { duration: 2500 });
        this.refresh();
      },
      error: () => this.snack.open('Failed to delete order', 'Dismiss', { duration: 3000 }),
    });
  }
}
