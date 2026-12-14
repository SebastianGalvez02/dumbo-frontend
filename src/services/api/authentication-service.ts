import type { AuthenticationService } from "@/services/contracts/authentication-service";
import { request } from "./http";
import { aSesion, type LoginDto, type MensajeDto } from "./mappers";

export const apiAuthenticationService: AuthenticationService = {
  async signIn({ mail, password }) {
    const datos = await request<LoginDto>("POST", "/api/auth/login", {
      body: { correo: mail, contrasena: password },
    });
    return aSesion(datos);
  },

  async signOut() {
    // El backend usa JWT sin estado: cerrar sesión es solo olvidar el token en el navegador.
  },

  async changePassword({ oldPassword, newPassword }, token) {
    await request<MensajeDto>("POST", "/api/auth/cambiar-contrasena", {
      token,
      body: { contrasenaActual: oldPassword, contrasenaNueva: newPassword },
    });
  },

  async requestPasswordReset({ mail }) {
    const respuesta = await request<MensajeDto>("POST", "/api/auth/recuperar-contrasena", {
      body: { correo: mail },
    });
    return { message: respuesta.mensaje };
  },

  async resetPassword({ mail, token, newPassword }) {
    await request<MensajeDto>("POST", "/api/auth/restablecer-contrasena", {
      body: { correo: mail, token, contrasenaNueva: newPassword },
    });
  },
};