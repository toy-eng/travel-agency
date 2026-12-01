export interface ApiErrorResponse<TDetails = unknown> {
  success: false;
  message: string;
  code: string;
  details?: TDetails;
}
