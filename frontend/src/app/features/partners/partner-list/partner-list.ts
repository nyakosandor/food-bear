import { Component, OnInit, inject, signal } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Partner } from '../../../core/models/models';
import { PartnerService } from '../../../core/services/partner.service';
import { AuthService } from '../../../core/services/auth.service';
import { PartnerFormDialogComponent, PartnerFormResult } from '../partner-form/partner-form.dialog';

@Component({
  selector: 'app-partner-list',
  imports: [MatTableModule, MatButtonModule, MatIconModule, MatTooltipModule, MatCardModule],
  template: `
    <section class="page">
      <header class="page-header">
        <h1>Partner restaurants</h1>
        <button
          mat-flat-button
          color="primary"
          [disabled]="!auth.isLoggedIn()"
          [matTooltip]="auth.isLoggedIn() ? '' : 'Login required'"
          (click)="openCreate()"
        >
          <mat-icon>add</mat-icon>
          New partner
        </button>
      </header>

      @if (partners().length === 0) {
        <mat-card class="empty-state" appearance="outlined">
          <mat-card-content>
            <mat-icon>storefront</mat-icon>
            <p>No partners yet.</p>
            <p class="muted">Add a restaurant with <strong>New partner</strong> when you are logged in.</p>
          </mat-card-content>
        </mat-card>
      } @else {
        <mat-card class="data-table-card" appearance="outlined">
          <table mat-table [dataSource]="partners()" class="full-width">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Name</th>
            <td mat-cell *matCellDef="let p">{{ p.name }}</td>
          </ng-container>
          <ng-container matColumnDef="address">
            <th mat-header-cell *matHeaderCellDef>Address</th>
            <td mat-cell *matCellDef="let p">{{ p.address }}</td>
          </ng-container>
          <ng-container matColumnDef="taxNumber">
            <th mat-header-cell *matHeaderCellDef>Tax number</th>
            <td mat-cell *matCellDef="let p">{{ p.taxNumber }}</td>
          </ng-container>
          <ng-container matColumnDef="phone">
            <th mat-header-cell *matHeaderCellDef>Phone</th>
            <td mat-cell *matCellDef="let p">{{ p.phone }}</td>
          </ng-container>
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef class="actions-col">Actions</th>
            <td mat-cell *matCellDef="let p" class="actions-col">
              <button
                mat-icon-button
                [disabled]="!auth.isLoggedIn()"
                [matTooltip]="auth.isLoggedIn() ? 'Edit' : 'Login required'"
                (click)="openEdit(p)"
              >
                <mat-icon>edit</mat-icon>
              </button>
              <button
                mat-icon-button
                [disabled]="!auth.isLoggedIn()"
                [matTooltip]="auth.isLoggedIn() ? 'Delete' : 'Login required'"
                (click)="remove(p)"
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
        width: 120px;
        text-align: right;
      }
      tr.mat-mdc-row:hover {
        background-color: rgba(0, 0, 0, 0.02);
      }
    `,
  ],
})
export class PartnerListComponent implements OnInit {
  private readonly api = inject(PartnerService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  protected readonly auth = inject(AuthService);

  protected readonly partners = signal<Partner[]>([]);
  protected readonly columns = ['name', 'address', 'taxNumber', 'phone', 'actions'];

  ngOnInit(): void {
    this.refresh();
  }

  private refresh(): void {
    this.api.list().subscribe((data) => this.partners.set(data));
  }

  openCreate(): void {
    const ref = this.dialog.open(PartnerFormDialogComponent, { data: {} });
    ref.afterClosed().subscribe((result: PartnerFormResult | undefined) => {
      if (!result) return;
      this.api.create(result).subscribe({
        next: () => {
          this.snack.open('Partner created', 'Dismiss', { duration: 2500 });
          this.refresh();
        },
        error: () => this.snack.open('Failed to create partner', 'Dismiss', { duration: 3000 }),
      });
    });
  }

  openEdit(partner: Partner): void {
    const ref = this.dialog.open(PartnerFormDialogComponent, { data: { partner } });
    ref.afterClosed().subscribe((result: PartnerFormResult | undefined) => {
      if (!result) return;
      this.api.update(partner.id, result).subscribe({
        next: () => {
          this.snack.open('Partner updated', 'Dismiss', { duration: 2500 });
          this.refresh();
        },
        error: () => this.snack.open('Failed to update partner', 'Dismiss', { duration: 3000 }),
      });
    });
  }

  remove(partner: Partner): void {
    if (!confirm(`Delete partner "${partner.name}"?`)) return;
    this.api.remove(partner.id).subscribe({
      next: () => {
        this.snack.open('Partner deleted', 'Dismiss', { duration: 2500 });
        this.refresh();
      },
      error: () => this.snack.open('Failed to delete partner', 'Dismiss', { duration: 3000 }),
    });
  }
}
