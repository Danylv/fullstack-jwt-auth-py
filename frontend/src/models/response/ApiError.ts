export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiError {
  message: string;
  errors: ApiFieldError[];
}