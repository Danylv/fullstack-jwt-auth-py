import axios, { isAxiosError } from "axios";
import { makeAutoObservable } from "mobx";
import { API_URL, setAccessToken, setOnAuthLost } from "../http";
import { IUser } from "../models/IUser";
import { AuthResponse } from "../models/response/AuthResponse";
import AuthService from "../services/AuthService";
import { ApiError } from "../models/response/ApiError";

function getErrorMessage(e: unknown): string {
  if (isAxiosError<Partial<ApiError>>(e)) {
    if (!e.response) return "Server is not responding";
    const data = e.response.data;
    const firstError = data?.errors?.[0];
    if (firstError) return `${data?.message}: ${firstError.message}`;
    if (data?.message) return data.message;
  }
  return "Unexpected error occurred";
}

export default class Store {
  user: IUser | null = null;

  isLoading = true;
  error = "";
  notice = "";

  constructor() {
    makeAutoObservable(this);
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

  setError(message: string) {
    this.error = message;
  }

  setNotice(message: string) {
    this.notice = message;
  }

  private applyAuth(data: AuthResponse) {
    setAccessToken(data.accessToken);
    this.setUser(data.user);
  }

  resetAuth() {
    setAccessToken(null);
    this.setUser(null);
    this.setError("");
    this.setNotice("");
  }

  async login(email: string, password: string) {
    this.setError("");
    try {
      const response = await AuthService.login(email, password);
      this.applyAuth(response.data);
    } catch (e) {
      this.setError(getErrorMessage(e));
    }
  }

  async registration(email: string, password: string) {
    this.setError("");
    try {
      const response = await AuthService.registration(email, password);
      this.applyAuth(response.data);
    } catch (e) {
      this.setError(getErrorMessage(e));
    }
  }

  async logout() {
    try {
      await AuthService.logout();
    } catch (e) {
      console.log(getErrorMessage(e));
    } finally {
      this.resetAuth();
    }
  }

  async resendActivation() {
    this.setError("");
    this.setNotice("");
    try {
      await AuthService.resendActivation();
      this.setNotice("Activation email sent");
    } catch (e) {
      this.setError(getErrorMessage(e));
    }
  }

  async checkAuth() {
    this.setLoading(true);
    try {
      const response = await axios.get<AuthResponse>(`${API_URL}/refresh`, {
        withCredentials: true,
      });
      this.applyAuth(response.data);
    } catch {
      this.resetAuth();
    } finally {
      this.setLoading(false);
    }
  }
}
