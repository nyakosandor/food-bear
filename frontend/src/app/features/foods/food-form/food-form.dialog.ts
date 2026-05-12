import { Component, Inject, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { Food, Partner } from '../../../core/models/models';
import { PartnerService } from '../../../core/services/partner.service';

export interface FoodDialogData {
  food?: Food;
}

export interface FoodFormResult {
  name: string;
  photoUrl: string;
  price: number;
  partnerId: number;
}

@Component({
  selector: 'app-food-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data.food ? 'Edit food' : 'New food' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Name</mat-label>
          <input matInput formControlName="name" required />
        </mat-form-field>
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Photo URL</mat-label>
          <input matInput formControlName="photoUrl" placeholder="https://..." />
        </mat-form-field>
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Price</mat-label>
          <input matInput type="number" formControlName="price" min="0" step="0.01" required />
        </mat-form-field>
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Partner</mat-label>
          <mat-select formControlName="partnerId" required>
            @for (p of partners(); track p.id) {
              <mat-option [value]="p.id">{{ p.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="cancel()">Cancel</button>
      <button mat-flat-button color="primary" [disabled]="form.invalid" (click)="save()">
        Save
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .dialog-form {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: min(380px, 100%);
        box-sizing: border-box;
        padding-top: 8px;
      }
    `,
  ],
})
export class FoodFormDialogComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly partnerApi = inject(PartnerService);
  private readonly dialogRef = inject<MatDialogRef<FoodFormDialogComponent, FoodFormResult | undefined>>(MatDialogRef);

  protected readonly partners = signal<Partner[]>([]);

  protected readonly form;

  constructor(@Inject(MAT_DIALOG_DATA) protected readonly data: FoodDialogData) {
    this.form = this.fb.nonNullable.group({
      name: [data.food?.name ?? '', Validators.required],
      photoUrl: [data.food?.photoUrl ?? ''],
      price: [data.food?.price ?? 0, [Validators.required, Validators.min(0)]],
      partnerId: [data.food?.partnerId ?? 0 as number, Validators.required],
    });
  }

  ngOnInit(): void {
    this.partnerApi.list().subscribe((p) => this.partners.set(p));
  }

  cancel(): void {
    this.dialogRef.close();
  }

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.dialogRef.close({
      name: v.name,
      photoUrl: v.photoUrl ?? '',
      price: Number(v.price),
      partnerId: Number(v.partnerId),
    });
  }
}
