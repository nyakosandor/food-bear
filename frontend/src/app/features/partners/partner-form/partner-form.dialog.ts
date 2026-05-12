import { Component, Inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { Partner } from '../../../core/models/models';

export interface PartnerDialogData {
  partner?: Partner;
}

export type PartnerFormResult = Omit<Partner, 'id'>;

@Component({
  selector: 'app-partner-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data.partner ? 'Edit partner' : 'New partner' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Name</mat-label>
          <input matInput formControlName="name" required />
        </mat-form-field>
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Address</mat-label>
          <input matInput formControlName="address" required />
        </mat-form-field>
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Tax number</mat-label>
          <input matInput formControlName="taxNumber" required />
        </mat-form-field>
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Phone</mat-label>
          <input matInput formControlName="phone" required />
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
        min-width: min(360px, 100%);
        box-sizing: border-box;
        padding-top: 8px;
      }
    `,
  ],
})
export class PartnerFormDialogComponent {
  protected readonly form;

  constructor(
    private readonly fb: FormBuilder,
    private readonly dialogRef: MatDialogRef<PartnerFormDialogComponent, PartnerFormResult | undefined>,
    @Inject(MAT_DIALOG_DATA) protected readonly data: PartnerDialogData,
  ) {
    this.form = this.fb.nonNullable.group({
      name: [data.partner?.name ?? '', Validators.required],
      address: [data.partner?.address ?? '', Validators.required],
      taxNumber: [data.partner?.taxNumber ?? '', Validators.required],
      phone: [data.partner?.phone ?? '', Validators.required],
    });
  }

  cancel(): void {
    this.dialogRef.close();
  }

  save(): void {
    if (this.form.invalid) return;
    this.dialogRef.close(this.form.getRawValue());
  }
}
