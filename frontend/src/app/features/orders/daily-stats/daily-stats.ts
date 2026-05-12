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

      <mat-card>
        <mat-card-content class="row">
          <mat-form-field appearance="outline">
            <mat-label>Date</mat-label>
            <input matInput type="date" [(ngModel)]="date" />
          </mat-form-field>
          <button mat-flat-button color="primary" (click)="load()">
            <mat-icon>analytics</mat-icon>
            Show stats
          </button>
        </mat-card-content>
      </mat-card>

      @if (stats(); as s) {
        <div class="results">
          <mat-card class="stat-card">
            <mat-card-content>
              <div class="label">Delivered orders</div>
              <div class="value">{{ s.deliveredCount }}</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="stat-card">
            <mat-card-content>
              <div class="label">Revenue</div>
              <div class="value">{{ s.revenue | currency: 'HUF' }}</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="stat-card">
            <mat-card-content>
              <div class="label">Date</div>
              <div class="value">{{ s.date }}</div>
            </mat-card-content>
          </mat-card>
        </div>
      }
    </section>
  `,
  styles: [
    `
      .row {
        display: flex;
        gap: 12px;
        align-items: center;
      }
      .results {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 16px;
        margin-top: 24px;
      }
      .stat-card .label {
        color: rgba(0, 0, 0, 0.6);
        font-size: 0.9rem;
        margin-bottom: 4px;
      }
      .stat-card .value {
        font-size: 2rem;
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
