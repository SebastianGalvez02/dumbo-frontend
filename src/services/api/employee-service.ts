import type { EmployeeService } from "@/services/contracts/employee-service";
import { ServiceError } from "@/services/contracts/service-error";
import type { Employee } from "@/types/users";
import { request } from "./http";
import { aContactoDto, aTrabajador, type PersonaDto } from "./mappers";

const RUTA = "/api/trabajadores";

async function listar(): Promise<Employee[]> {
  const datos = await request<PersonaDto[]>("GET", RUTA);
  return datos.map(aTrabajador);
}

/** El backend responde 204 al editar: se vuelve a pedir el trabajador actualizado. */
async function buscar(id: number): Promise<Employee> {
  const trabajador = (await listar()).find((t) => t.id === id);
  if (!trabajador) throw new ServiceError("NOT_FOUND", "Trabajador no encontrado");
  return trabajador;
}

export const apiEmployeeService: EmployeeService = {
  list: listar,

  async create(input) {
    const datos = await request<PersonaDto>("POST", RUTA, { body: aContactoDto(input) });
    return aTrabajador(datos);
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