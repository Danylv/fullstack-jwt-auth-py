import axios, { isAxiosError } from "axios";
import { makeAutoObservable } from "mobx";
import { API_URL, setAccessToken, setOnAuthLost } from "../http";
import { IUser } from "../models/IUser";
import { AuthResponse } from "../models/response/AuthResponse";
import AuthService from "../services/AuthService";

function getErrorMessage(e: unknown): string {
  if (isAxiosError(e)) {
    if (!e.response) return "The server is unavailable";
    const data = e.response.data;
    if (data?.errors?.length) return `${data.message}: ${data.errors[0].message}`;
    if (data?.message) return data.message;
  }
  return "Unexpected error";
}

export default class Store {
  user = {} as IUser;
  isAuth = false;
  isLoading = true;
  error = "";
  notice = "";

  constructor() {
    makeAutoObservable(this);
    setOnAuthLost(() => this.resetAuth());
  }

  setAuth(bool: boolean) {
    this.isAuth = bool;
  }

  setUser(user: IUser) {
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
    this.setAuth(true);
    this.setUser(data.user);
  }

  resetAuth() {
    setAccessToken(null);
    this.setAuth(false);
    this.setUser({} as IUser);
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
