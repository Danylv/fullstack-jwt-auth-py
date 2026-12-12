import { AxiosResponse } from "axios";
import $api from "../http";
import { AuthResponse } from "../models/response/AuthResponse";

export default class AuthService {
  static async login(email: string, password: string): Promise<AxiosResponse<AuthResponse>> {
    return $api.post<AuthResponse>("/login", { email, password });
  }

  static async registration(email: string, password: string): Promise<AxiosResponse<AuthResponse>> {
    return $api.post<AuthResponse>("/registration", { email, password });
  }

  static async logout(): Promise<void> {
    await $api.post("/logout");
  }

  static async refresh(): Promise<AuthResponse> {
    const response = await $api.get<AuthResponse>("/refresh", { withCredentials: true });
    return response.data;
  }

  static async resendActivation(): Promise<void> {
    await $api.post("/resend-activation");
  }
}
