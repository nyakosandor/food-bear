import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DailyStats } from '../../../core/models/models';
import { OrderService } from '../../../core/services/order.service';

@Component({
  selector: 'app-daily-stats',
  imports: [
    CurrencyPipe,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
  ],
  template: `
    <section class="page">
      <header class="page-header">
        <h1>Daily delivery stats</h1>
      </header>

      <mat-card appearance="outlined" class="filter-card">
        <mat-card-header>
          <mat-card-title>Select date</mat-card-title>
          <mat-card-subtitle>Delivered orders and revenue for that calendar day</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content class="stats-filter-row">
          <mat-form-field appearance="outline" class="date-field">
            <mat-label>Date</mat-label>
            <input matInput type="date" [(ngModel)]="date" />
          </mat-form-field>
          <button mat-flat-button color="primary" type="button" (click)="load()">
            <mat-icon>analytics</mat-icon>
            Show stats
          </button>
        </mat-card-content>
      </mat-card>

      @if (stats(); as s) {
        <div class="results">
          <mat-card class="stat-card" appearance="outlined">
            <mat-card-content>
              <div class="label">Delivered orders</div>
              <div class="value kpi">{{ s.deliveredCount }}</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="stat-card" appearance="outlined">
            <mat-card-content>
              <div class="label">Revenue</div>
              <div class="value kpi">{{ s.revenue | currency: 'HUF' }}</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="stat-card stat-card-meta" appearance="outlined">
            <mat-card-content>
              <div class="label">Date</div>
              <div class="value meta">{{ s.date }}</div>
            </mat-card-content>
          </mat-card>
        </div>
      }
    </section>
  `,
  styles: [
    `
      .stats-filter-row {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        align-items: center;
      }
      .date-field {
        min-width: min(220px, 100%);
        flex: 1 1 200px;
      }
      .results {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: var(--section-gap, 16px);
        margin-top: var(--section-gap, 24px);
      }
      .stat-card .label {
        color: rgba(0, 0, 0, 0.6);
        font-size: 0.9rem;
        margin-bottom: 4px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        font-weight: 500;
      }
      .stat-card .value.kpi {
        font-size: 2.25rem;
        font-weight: 600;
        letter-spacing: -0.02em;
        line-height: 1.1;
      }
      .stat-card .value.meta {
        font-size: 1.35rem;
        font-weight: 600;
      }
    `,
  ],
})
export class DailyStatsComponent implements OnInit {
  private readonly api = inject(OrderService);
  private readonly snack = inject(MatSnackBar);

  protected date = new Date().toISOString().slice(0, 10);
  protected readonly stats = signal<DailyStats | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    if (!this.date) return;
    this.api.dailyStats(this.date).subscribe({
      next: (s) => this.stats.set(s),
      error: () => this.snack.open('Failed to load stats', 'Dismiss', { duration: 3000 }),
    });
  }
}
