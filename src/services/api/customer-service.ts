import type { CustomerService } from "@/services/contracts/customer-service";
import { request } from "./http";
import { aCliente, aContactoDto, type MensajeDto, type PersonaDto } from "./mappers";

export const apiCustomerService: CustomerService = {
  async list() {
    const datos = await request<PersonaDto[]>("GET", "/api/clientes");
    return datos.map(aCliente);
  },

  async register(input) {
    await request<MensajeDto>("POST", "/api/auth/registro", { body: aContactoDto(input) });
    // El registro público no devuelve el cliente creado: se arma con los datos enviados.
    return { id: 0, ...input, role: "Cliente", isEnabled: true };
  },

  async registerByEmployee(input) {
    const datos = await request<PersonaDto>("POST", "/api/clientes", { body: aContactoDto(input) });
    return aCliente(datos);
  },
};