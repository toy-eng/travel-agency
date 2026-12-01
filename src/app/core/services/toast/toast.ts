import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ToastComponent, type ToastType } from '../../../shared/components/toast/toast';

@Injectable({
  providedIn: 'root',
})
export class ToastService {
  private readonly snackBar = inject(MatSnackBar);

  success(message: string): void {
    this.show(message, 'success', 4000);
  }

  error(message: string): void {
    this.show(message, 'error', 5000);
  }

  private show(message: string, type: ToastType, duration: number): void {
    this.snackBar.openFromComponent(ToastComponent, {
      data: { message, type },
      duration,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['app-toast', `app-toast-${type}`],
    });
  }
}
