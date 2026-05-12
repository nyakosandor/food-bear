import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Food, Partner } from '../../../core/models/models';
import { PartnerService } from '../../../core/services/partner.service';
import { FoodService } from '../../../core/services/food.service';
import { OrderService } from '../../../core/services/order.service';
import { AuthService } from '../../../core/services/auth.service';

interface BasketItem {
  food: Food;
  quantity: number;
}

@Component({
  selector: 'app-order-create',
  imports: [
    RouterLink,
    CurrencyPipe,
    FormsModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatTableModule,
    MatTooltipModule,
  ],
  template: `
    <section class="page">
      <header class="page-header">
        <h1>Create order</h1>
      </header>

      @if (!auth.isLoggedIn()) {
        <mat-card class="warning">
          <mat-card-content>
            You must <a routerLink="/login">log in</a> to create orders.
          </mat-card-content>
        </mat-card>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" class="order-form">
        <mat-card appearance="outlined">
          <mat-card-header>
            <mat-card-title>Customer</mat-card-title>
            <mat-card-subtitle>Delivery details</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content class="customer-row">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Customer name</mat-label>
              <input matInput formControlName="customerName" required />
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Customer address</mat-label>
              <input matInput formControlName="customerAddress" required />
            </mat-form-field>
          </mat-card-content>
        </mat-card>

        <mat-card appearance="outlined">
          <mat-card-header>
            <mat-card-title>Pick foods</mat-card-title>
            <mat-card-subtitle>Partner, dish, then add to basket</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <div class="picker-row">
              <mat-form-field appearance="outline" class="picker-field">
                <mat-label>Partner</mat-label>
                <mat-select [(value)]="selectedPartnerId" (selectionChange)="loadFoods()">
                  @for (p of partners(); track p.id) {
                    <mat-option [value]="p.id">{{ p.name }}</mat-option>
                  }
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline" class="picker-field">
                <mat-label>Food</mat-label>
                <mat-select [(value)]="selectedFoodId" [disabled]="foods().length === 0">
                  @for (f of foods(); track f.id) {
                    <mat-option [value]="f.id">
                      {{ f.name }} — {{ f.price | currency: 'HUF' }}
                    </mat-option>
                  }
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline" class="qty-field">
                <mat-label>Qty</mat-label>
                <input matInput type="number" min="1" [(ngModel)]="qty" [ngModelOptions]="{ standalone: true }" />
              </mat-form-field>

              <button
                mat-flat-button
                color="accent"
                type="button"
                [disabled]="!canAdd()"
                (click)="addToBasket()"
              >
                <mat-icon>add_shopping_cart</mat-icon>
                Add
              </button>
            </div>
          </mat-card-content>
        </mat-card>

        <mat-card appearance="outlined">
          <mat-card-header>
            <mat-card-title>Basket</mat-card-title>
            <mat-card-subtitle>Review line items before placing the order</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            @if (basket().length === 0) {
              <p class="muted">No items yet.</p>
            } @else {
              <table mat-table [dataSource]="basket()" class="full-width">
                <ng-container matColumnDef="name">
                  <th mat-header-cell *matHeaderCellDef>Food</th>
                  <td mat-cell *matCellDef="let i">{{ i.food.name }}</td>
                </ng-container>
                <ng-container matColumnDef="price">
                  <th mat-header-cell *matHeaderCellDef>Unit price</th>
                  <td mat-cell *matCellDef="let i">{{ i.food.price | currency: 'HUF' }}</td>
                </ng-container>
                <ng-container matColumnDef="qty">
                  <th mat-header-cell *matHeaderCellDef>Qty</th>
                  <td mat-cell *matCellDef="let i">{{ i.quantity }}</td>
                </ng-container>
                <ng-container matColumnDef="subtotal">
                  <th mat-header-cell *matHeaderCellDef>Subtotal</th>
                  <td mat-cell *matCellDef="let i">
                    {{ i.food.price * i.quantity | currency: 'HUF' }}
                  </td>
                </ng-container>
                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef></th>
                  <td mat-cell *matCellDef="let i; let idx = index">
                    <button mat-icon-button type="button" (click)="removeAt(idx)" matTooltip="Remove">
                      <mat-icon>close</mat-icon>
                    </button>
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="basketColumns"></tr>
                <tr mat-row *matRowDef="let row; columns: basketColumns"></tr>
              </table>
              <p class="total">Total: <strong>{{ total() | currency: 'HUF' }}</strong></p>
            }
          </mat-card-content>
          <mat-card-actions align="end">
            <button mat-button type="button" (click)="cancel()">Cancel</button>
            <button
              mat-flat-button
              color="primary"
              type="submit"
              [disabled]="form.invalid || basket().length === 0 || !auth.isLoggedIn() || submitting()"
              [matTooltip]="auth.isLoggedIn() ? '' : 'Login required'"
            >
              <mat-icon>check</mat-icon>
              Place order
            </button>
          </mat-card-actions>
        </mat-card>
      </form>
    </section>
  `,
  styles: [
    `
      .order-form {
        display: flex;
        flex-direction: column;
        gap: var(--section-gap, 20px);
      }
      .customer-row {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .picker-row {
        display: flex;
        gap: 12px;
        align-items: center;
        flex-wrap: wrap;
      }
      .picker-field {
        flex: 1 1 200px;
        min-width: 180px;
      }
      .qty-field {
        width: 80px;
      }
      .muted {
        color: rgba(0, 0, 0, 0.6);
      }
      .total {
        text-align: right;
        font-size: 1.1rem;
        margin-top: 8px;
      }
      .warning {
        background: #fff3e0;
        margin-bottom: 16px;
      }
    `,
  ],
})
export class OrderCreateComponent implements OnInit {
  private readonly partnerApi = inject(PartnerService);
  private readonly foodApi = inject(FoodService);
  private readonly orderApi = inject(OrderService);
  private readonly snack = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  protected readonly auth = inject(AuthService);

  protected readonly partners = signal<Partner[]>([]);
  protected readonly foods = signal<Food[]>([]);
  protected readonly basket = signal<BasketItem[]>([]);
  protected readonly submitting = signal(false);

  protected selectedPartnerId: number | null = null;
  protected selectedFoodId: number | null = null;
  protected qty = 1;

  protected readonly form = this.fb.nonNullable.group({
    customerName: ['', Validators.required],
    customerAddress: ['', Validators.required],
  });

  protected readonly basketColumns = ['name', 'price', 'qty', 'subtotal', 'actions'];
  protected readonly total = computed(() =>
    this.basket().reduce((s, i) => s + i.food.price * i.quantity, 0),
  );

  ngOnInit(): void {
    this.partnerApi.list().subscribe((p) => this.partners.set(p));
  }

  loadFoods(): void {
    this.selectedFoodId = null;
    if (!this.selectedPartnerId) {
      this.foods.set([]);
      return;
    }
    this.foodApi.list(this.selectedPartnerId).subscribe((f) => this.foods.set(f));
  }

  canAdd(): boolean {
    return !!this.selectedFoodId && this.qty > 0;
  }

  addToBasket(): void {
    const food = this.foods().find((f) => f.id === this.selectedFoodId);
    if (!food) return;
    const existing = this.basket().find((b) => b.food.id === food.id);
    if (existing) {
      this.basket.update((list) =>
        list.map((b) => (b.food.id === food.id ? { ...b, quantity: b.quantity + this.qty } : b)),
      );
    } else {
      this.basket.update((list) => [...list, { food, quantity: this.qty }]);
    }
    this.qty = 1;
  }

  removeAt(index: number): void {
    this.basket.update((list) => list.filter((_, i) => i !== index));
  }

  cancel(): void {
    this.router.navigate(['/orders']);
  }

  submit(): void {
    if (this.form.invalid || this.basket().length === 0) return;
    this.submitting.set(true);
    const v = this.form.getRawValue();
    this.orderApi
      .create({
        customerName: v.customerName,
        customerAddress: v.customerAddress,
        items: this.basket().map((b) => ({ foodId: b.food.id, quantity: b.quantity })),
      })
      .subscribe({
        next: (order) => {
          this.snack.open(`Order #${order.id} created`, 'Dismiss', { duration: 2500 });
          this.router.navigate(['/orders']);
        },
        error: () => {
          this.submitting.set(false);
          this.snack.open('Failed to create order', 'Dismiss', { duration: 3000 });
        },
      });
  }
}
