import axios, { isAxiosError } from "axios";
import { makeAutoObservable } from "mobx";
import { API_URL, setAccessToken, setOnAuthLost } from "../http";
import { IUser } from "../models/IUser";
import { AuthResponse } from "../models/response/AuthResponse";
import AuthService from "../services/AuthService";
import { ApiError, ApiFieldError } from "../models/response/ApiError";

// Error messages for specific fields are stored in the store.errors array, 
// and general errors are stored under the "general" field.
const GENERAL = "general";
const SESSION_FLAG = "hasSession";

function getErrors(e: unknown): ApiFieldError[] {
  if (isAxiosError<ApiError>(e)) {
    if (!e.response) return [{ field: GENERAL, message: "Server is not responding" }];
    const data = e.response.data;
    if (data?.errors?.length) return data.errors;
    if (data?.message) return [{ field: GENERAL, message: data.message }];
  }
  return [{ field: GENERAL, message: "Unexpected error occurred" }];
}

export default class Store {
  user: IUser | null = null;

  isLoading: boolean = true;
  errors: ApiFieldError[] = [];
  notice: string = "";

  constructor() {
    makeAutoObservable(this, { errorFor: false });
    setOnAuthLost(() => this.resetAuth());
  }

  get isAuth(): boolean {
    return this.user !== null;
  }

  setUser(user: IUser | null) {
    this.user = user;
  }


  setLoading(bool: boolean) {
    this.isLoading = bool;
  }

  setErrors(errors: ApiFieldError[]) {
    this.errors = errors;
  }

  
  errorFor(field: string): string | undefined {
    return this.errors.find((err) => err.field === field)?.message;
  }

  get generalError(): string | undefined {
    return this.errorFor(GENERAL);
  }

  setNotice(message: string) {
    this.notice = message;
  }

  private applyAuth(data: AuthResponse) {
    setAccessToken(data.accessToken);
    this.setUser(data.user);
    localStorage.setItem(SESSION_FLAG, "1");
  }

  resetAuth() {
    setAccessToken(null);
    this.setUser(null);
    this.setErrors([]);
    this.setNotice("");
    localStorage.removeItem(SESSION_FLAG);
  }

  async login(email: string, password: string) {
    this.setErrors([]);
    try {
      const response = await AuthService.login(email, password);
      this.applyAuth(response.data);
    } catch (e) {
      this.setErrors(getErrors(e));
    }
  }

  async registration(email: string, password: string) {
    this.setErrors([]);
    try {
      const response = await AuthService.registration(email, password);
      this.applyAuth(response.data);
    } catch (e) {
      this.setErrors(getErrors(e));
    }
  }

  async logout() {
    try {
      await AuthService.logout();
    } catch (e) {
      console.log(getErrors(e));
    } finally {
      this.resetAuth();
    }
  }

  async resendActivation() {
    this.setErrors([]);
    this.setNotice("");
    try {
      await AuthService.resendActivation();
      this.setNotice("Activation email sent");
    } catch (e) {
      this.setErrors(getErrors(e));
    }
  }

  async checkAuth() {
    if (!localStorage.getItem(SESSION_FLAG)) {
      this.setLoading(false);
      return;
    }

    this.setLoading(true);
    try {
      const authRefresh = await AuthService.refresh();
      this.applyAuth(authRefresh);
    } catch {
      this.resetAuth();
    } finally {
      this.setLoading(false);
    }
  }
}
