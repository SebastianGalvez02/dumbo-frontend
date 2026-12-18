import type { CustomerService } from "@/services/contracts/customer-service";
import { ServiceError } from "@/services/contracts/service-error";
import type { Customer } from "@/types/users";
import { request } from "./http";
import { aCliente, aContactoDto, type MensajeDto, type PersonaDto } from "./mappers";

const RUTA = "/api/clientes";

async function listar(): Promise<Customer[]> {
  const datos = await request<PersonaDto[] | MensajeDto>("GET", RUTA);
  // Si no hay clientes, el backend responde { mensaje } en vez de una lista vacía.
  return Array.isArray(datos) ? datos.map(aCliente) : [];
}

/** El backend responde 204 al editar: se vuelve a pedir el cliente actualizado. */
async function buscar(id: number): Promise<Customer> {
  const cliente = (await listar()).find((c) => c.id === id);
  if (!cliente) throw new ServiceError("NOT_FOUND", "Cliente no encontrado");
  return cliente;
}

export const apiCustomerService: CustomerService = {
  list: listar,

  async register(input) {
    const datos = await request<{ mensaje: string; correoEnviado?: boolean }>("POST", "/api/auth/registro", {
      body: aContactoDto(input),
    });
    // El registro público no devuelve el cliente creado: se arma con los datos enviados.
    return {
      customer: { id: 0, ...input, role: "Cliente", isEnabled: true },
      mailSent: datos.correoEnviado ?? true,
      message: datos.mensaje,
    };
  },

  async registerByEmployee(input) {
    const datos = await request<PersonaDto & { mensaje: string; correoEnviado: boolean }>("POST", RUTA, {
      body: aContactoDto(input),
    });
    return { customer: aCliente(datos), mailSent: datos.correoEnviado, message: datos.mensaje };
  },

  async update(id, input) {
    // El backend exige todos los campos: se completan con los datos actuales.
    const actual = await buscar(id);
    await request("PUT", `${RUTA}/${id}`, {
      body: aContactoDto({
        name: input.name ?? actual.name,
        lastName: input.lastName ?? actual.lastName,
        phone: input.phone ?? actual.phone,
        mail: input.mail ?? actual.mail,
      }),
    });
    return buscar(id);
  },

  async changeStatus(id, { isEnabled }) {
    await request("PATCH", `${RUTA}/${id}/estado`, { body: { habilitado: isEnabled } });
    return buscar(id);
  },
};