import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';

@Component({
  selector: 'app-logout-confirm-dialog',
  imports: [MatDialogModule],
  templateUrl: './logout-confirm-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LogoutConfirmDialog {
  private readonly dialogRef = inject(MatDialogRef<LogoutConfirmDialog, boolean>);

  cancel(): void {
    this.dialogRef.close(false);
  }

  confirm(): void {
    this.dialogRef.close(true);
  }
}
