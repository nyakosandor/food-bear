import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Food } from '../../../core/models/models';
import { FoodService } from '../../../core/services/food.service';
import { AuthService } from '../../../core/services/auth.service';
import { FoodFormDialogComponent, FoodFormResult } from '../food-form/food-form.dialog';

@Component({
  selector: 'app-food-list',
  imports: [CurrencyPipe, MatButtonModule, MatIconModule, MatTooltipModule, MatCardModule],
  template: `
    <section class="page">
      <header class="page-header">
        <h1>Foods</h1>
        <button
          mat-flat-button
          color="primary"
          [disabled]="!auth.isLoggedIn()"
          [matTooltip]="auth.isLoggedIn() ? '' : 'Login required'"
          (click)="openCreate()"
        >
          <mat-icon>add</mat-icon>
          New food
        </button>
      </header>

      @if (foods().length === 0) {
        <mat-card class="empty-state" appearance="outlined">
          <mat-card-content>
            <mat-icon>restaurant_menu</mat-icon>
            <p>No foods yet.</p>
            <p class="muted">Seed the database or add items with <strong>New food</strong> when logged in.</p>
          </mat-card-content>
        </mat-card>
      } @else {
        <div class="cards">
          @for (f of foods(); track f.id) {
            <mat-card class="food-card" appearance="outlined">
              @if (f.photoUrl && !brokenPhoto(f.id)) {
                <img
                  mat-card-image
                  [src]="f.photoUrl"
                  [alt]="f.name"
                  loading="lazy"
                  (error)="onPhotoError(f.id)"
                />
              } @else {
                <div class="placeholder">
                  <mat-icon>fastfood</mat-icon>
                </div>
              }
              <mat-card-content>
                <h3>{{ f.name }}</h3>
                <p class="muted">{{ f.partner?.name }}</p>
                <p class="price">{{ f.price | currency: 'HUF' }}</p>
              </mat-card-content>
              <mat-card-actions align="end">
                <button
                  mat-icon-button
                  [disabled]="!auth.isLoggedIn()"
                  [matTooltip]="auth.isLoggedIn() ? 'Edit' : 'Login required'"
                  (click)="openEdit(f)"
                >
                  <mat-icon>edit</mat-icon>
                </button>
                <button
                  mat-icon-button
                  [disabled]="!auth.isLoggedIn()"
                  [matTooltip]="auth.isLoggedIn() ? 'Delete' : 'Login required'"
                  (click)="remove(f)"
                >
                  <mat-icon>delete</mat-icon>
                </button>
              </mat-card-actions>
            </mat-card>
          }
        </div>
      }
    </section>
  `,
  styles: [
    `
      .cards {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
        gap: var(--section-gap, 16px);
      }
      .food-card img {
        height: 160px;
        object-fit: cover;
      }
      .placeholder {
        height: 160px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #eee;
        color: #999;
        mat-icon {
          font-size: 48px;
          width: 48px;
          height: 48px;
        }
      }
      .food-card h3 {
        margin: 8px 0 4px;
      }
      .muted {
        color: rgba(0, 0, 0, 0.6);
        font-size: 0.85rem;
        margin: 0 0 4px;
      }
      .price {
        font-weight: 600;
        margin: 0;
      }
    `,
  ],
})
export class FoodListComponent implements OnInit {
  private readonly api = inject(FoodService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  protected readonly auth = inject(AuthService);

  protected readonly foods = signal<Food[]>([]);
  /** Food ids whose remote photo failed to load (404, blocked, etc.). */
  private readonly brokenPhotoIds = signal(new Set<number>());

  ngOnInit(): void {
    this.refresh();
  }

  private refresh(): void {
    this.brokenPhotoIds.set(new Set());
    this.api.list().subscribe((data) => this.foods.set(data));
  }

  protected brokenPhoto(id: number): boolean {
    return this.brokenPhotoIds().has(id);
  }

  protected onPhotoError(id: number): void {
    this.brokenPhotoIds.update((prev) => new Set(prev).add(id));
  }

  openCreate(): void {
    const ref = this.dialog.open(FoodFormDialogComponent, { data: {} });
    ref.afterClosed().subscribe((result: FoodFormResult | undefined) => {
      if (!result) return;
      this.api.create(result).subscribe({
        next: () => {
          this.snack.open('Food created', 'Dismiss', { duration: 2500 });
          this.refresh();
        },
        error: () => this.snack.open('Failed to create food', 'Dismiss', { duration: 3000 }),
      });
    });
  }

  openEdit(food: Food): void {
    const ref = this.dialog.open(FoodFormDialogComponent, { data: { food } });
    ref.afterClosed().subscribe((result: FoodFormResult | undefined) => {
      if (!result) return;
      this.api.update(food.id, result).subscribe({
        next: () => {
          this.snack.open('Food updated', 'Dismiss', { duration: 2500 });
          this.refresh();
        },
        error: () => this.snack.open('Failed to update food', 'Dismiss', { duration: 3000 }),
      });
    });
  }

  remove(food: Food): void {
    if (!confirm(`Delete food "${food.name}"?`)) return;
    this.api.remove(food.id).subscribe({
      next: () => {
        this.snack.open('Food deleted', 'Dismiss', { duration: 2500 });
        this.refresh();
      },
      error: () => this.snack.open('Failed to delete food', 'Dismiss', { duration: 3000 }),
    });
  }
}
