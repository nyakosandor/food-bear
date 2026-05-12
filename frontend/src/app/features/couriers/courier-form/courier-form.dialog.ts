import { Component, Inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { Courier } from '../../../core/models/models';

export interface CourierDialogData {
  courier?: Courier;
}

export interface CourierFormResult {
  name: string;
  capacity: number;
  isBusy: boolean;
}

@Component({
  selector: 'app-courier-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatCheckboxModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data.courier ? 'Edit courier' : 'New courier' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Name</mat-label>
          <input matInput formControlName="name" required />
        </mat-form-field>
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Capacity</mat-label>
          <input matInput type="number" formControlName="capacity" min="1" required />
        </mat-form-field>
        <mat-checkbox formControlName="isBusy">Currently busy (delivering)</mat-checkbox>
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
        gap: 8px;
        min-width: min(320px, 100%);
        box-sizing: border-box;
        padding-top: 8px;
      }
    `,
  ],
})
export class CourierFormDialogComponent {
  protected readonly form;

  constructor(
    private readonly fb: FormBuilder,
    private readonly dialogRef: MatDialogRef<CourierFormDialogComponent, CourierFormResult | undefined>,
    @Inject(MAT_DIALOG_DATA) protected readonly data: CourierDialogData,
  ) {
    this.form = this.fb.nonNullable.group({
      name: [data.courier?.name ?? '', Validators.required],
      capacity: [data.courier?.capacity ?? 1, [Validators.required, Validators.min(1)]],
      isBusy: [data.courier?.isBusy ?? false],
    });
  }

  cancel(): void {
    this.dialogRef.close();
  }

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.dialogRef.close({
      name: v.name,
      capacity: Number(v.capacity),
      isBusy: !!v.isBusy,
    });
  }
}
