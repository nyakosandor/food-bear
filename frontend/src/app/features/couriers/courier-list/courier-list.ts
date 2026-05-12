import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Courier } from '../../../core/models/models';
import { CourierService } from '../../../core/services/courier.service';
import { AuthService } from '../../../core/services/auth.service';
import {
  CourierFormDialogComponent,
  CourierFormResult,
} from '../courier-form/courier-form.dialog';

@Component({
  selector: 'app-courier-list',
  imports: [
    RouterLink,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatChipsModule,
    MatCardModule,
  ],
  template: `
    <section class="page">
      <header class="page-header">
        <h1>Couriers</h1>
        <button
          mat-flat-button
          color="primary"
          [disabled]="!auth.isLoggedIn()"
          [matTooltip]="auth.isLoggedIn() ? '' : 'Login required'"
          (click)="openCreate()"
        >
          <mat-icon>add</mat-icon>
          New courier
        </button>
      </header>

      @if (couriers().length === 0) {
        <mat-card class="empty-state" appearance="outlined">
          <mat-card-content>
            <mat-icon>local_shipping</mat-icon>
            <p>No couriers yet.</p>
            <p class="muted">Add couriers with <strong>New courier</strong> when you are logged in.</p>
          </mat-card-content>
        </mat-card>
      } @else {
        <mat-card class="data-table-card" appearance="outlined">
          <table mat-table [dataSource]="couriers()" class="full-width">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Name</th>
            <td mat-cell *matCellDef="let c">{{ c.name }}</td>
          </ng-container>
          <ng-container matColumnDef="capacity">
            <th mat-header-cell *matHeaderCellDef>Capacity</th>
            <td mat-cell *matCellDef="let c">{{ c.capacity }}</td>
          </ng-container>
          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let c">
              @if (c.isBusy) {
                <mat-chip class="busy">Busy</mat-chip>
              } @else {
                <mat-chip class="free">Free</mat-chip>
              }
            </td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef class="actions-col">Actions</th>
            <td mat-cell *matCellDef="let c" class="actions-col">
              <a mat-icon-button [routerLink]="['/couriers', c.id, 'orders']" matTooltip="View orders">
                <mat-icon>list_alt</mat-icon>
              </a>
              <button
                mat-icon-button
                [disabled]="!auth.isLoggedIn()"
                [matTooltip]="auth.isLoggedIn() ? 'Edit' : 'Login required'"
                (click)="openEdit(c)"
              >
                <mat-icon>edit</mat-icon>
              </button>
              <button
                mat-icon-button
                [disabled]="!auth.isLoggedIn()"
                [matTooltip]="auth.isLoggedIn() ? 'Delete' : 'Login required'"
                (click)="remove(c)"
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
      .actions-col {
        width: 160px;
        text-align: right;
      }
      tr.mat-mdc-row:hover {
        background-color: rgba(0, 0, 0, 0.02);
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
export class CourierListComponent implements OnInit {
  private readonly api = inject(CourierService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  protected readonly auth = inject(AuthService);

  protected readonly couriers = signal<Courier[]>([]);
  protected readonly columns = ['name', 'capacity', 'status', 'actions'];

  ngOnInit(): void {
    this.refresh();
  }

  private refresh(): void {
    this.api.list().subscribe((data) => this.couriers.set(data));
  }

  openCreate(): void {
    const ref = this.dialog.open(CourierFormDialogComponent, { data: {} });
    ref.afterClosed().subscribe((result: CourierFormResult | undefined) => {
      if (!result) return;
      this.api.create(result).subscribe({
        next: () => {
          this.snack.open('Courier created', 'Dismiss', { duration: 2500 });
          this.refresh();
        },
        error: () => this.snack.open('Failed to create courier', 'Dismiss', { duration: 3000 }),
      });
    });
  }

  openEdit(courier: Courier): void {
    const ref = this.dialog.open(CourierFormDialogComponent, { data: { courier } });
    ref.afterClosed().subscribe((result: CourierFormResult | undefined) => {
      if (!result) return;
      this.api.update(courier.id, result).subscribe({
        next: () => {
          this.snack.open('Courier updated', 'Dismiss', { duration: 2500 });
          this.refresh();
        },
        error: () => this.snack.open('Failed to update courier', 'Dismiss', { duration: 3000 }),
      });
    });
  }

  remove(courier: Courier): void {
    if (!confirm(`Delete courier "${courier.name}"?`)) return;
    this.api.remove(courier.id).subscribe({
      next: () => {
        this.snack.open('Courier deleted', 'Dismiss', { duration: 2500 });
        this.refresh();
      },
      error: () => this.snack.open('Failed to delete courier', 'Dismiss', { duration: 3000 }),
    });
  }
}
