import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
  ],
  template: `
    <section class="auth-page">
      <mat-card appearance="outlined" class="auth-card">
        <mat-card-header>
          <mat-card-title>Log in</mat-card-title>
          <mat-card-subtitle>Access admin actions</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="submit()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Username</mat-label>
              <input matInput formControlName="username" autocomplete="username" required />
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Password</mat-label>
              <input
                matInput
                type="password"
                formControlName="password"
                autocomplete="current-password"
                required
              />
            </mat-form-field>
            <button
              mat-flat-button
              color="primary"
              type="submit"
              class="full-width"
              [disabled]="form.invalid || loading()"
            >
              <mat-icon>login</mat-icon>
              Log in
            </button>
          </form>
          <p class="hint">
            No account yet? <a routerLink="/register">Register</a>.
          </p>
        </mat-card-content>
      </mat-card>
    </section>
  `,
  styles: [
    `
      .auth-page {
        max-width: min(420px, 100%);
        margin: 48px auto;
        padding: 0 var(--page-padding, 16px);
        box-sizing: border-box;
      }
      .auth-card mat-card-header {
        padding-bottom: 0;
      }
      form {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 8px;
      }
      .hint {
        margin-top: 16px;
        text-align: center;
      }
    `,
  ],
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly snack = inject(MatSnackBar);
  private readonly fb = inject(FormBuilder);

  protected readonly loading = signal(false);
  protected readonly form = this.fb.nonNullable.group({
    username: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    const v = this.form.getRawValue();
    this.auth.login(v.username, v.password).subscribe({
      next: () => {
        this.snack.open('Logged in', 'Dismiss', { duration: 2000 });
        this.router.navigate(['/']);
      },
      error: () => {
        this.loading.set(false);
        this.snack.open('Invalid credentials', 'Dismiss', { duration: 3000 });
      },
    });
  }
}
