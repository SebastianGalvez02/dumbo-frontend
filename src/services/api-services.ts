
import { getSession } from "@/context/session-store";
import { ApiError, apiGet, apiPatch, apiPost, apiPut } from "@/lib/api";
import type { Product } from "@/types/product";
import type { Role } from "@/types/role";
import type { UserContact } from "@/types/users";
import type { Services } from ".";
import { ServiceError } from "./contracts/service-error";

type UsuarioApi = {
  id: number; nombres: string; apellidos: string; telefono: string; correo: string; habilitado: boolean;
};
type SesionApi = Omit<UsuarioApi, "telefono" | "habilitado"> & {
  rol: Role; debeCambiarContrasena: boolean; token: string; expira: string;
};
type ProductoApi = {
  id: number; codigo: string; nombre: string; categoria: string; precio: number; stock: number;
  imagen: string | null; descripcion: string | null; marca: string | null;
};
type ImportacionApi = { registrados: number; errores: { fila: number; motivos: string[] }[] };

export function tokenSesion(): string {
  const sesion = getSession();
  if (!sesion) throw new ApiError(401, "Inicia sesión nuevamente.");
  return sesion.token;
}

function contacto(input: Partial<UserContact>) {
  return { nombres: input.name, apellidos: input.lastName, correo: input.mail, telefono: input.phone };
}

function usuario<R extends "Cliente" | "Trabajador">(datos: UsuarioApi, role: R) {
  return {
    id: datos.id, name: datos.nombres, lastName: datos.apellidos, mail: datos.correo,
    phone: datos.telefono, role, isEnabled: datos.habilitado,
  };
}

export function producto(datos: ProductoApi): Product {
  return {
    id: datos.id, code: datos.codigo, name: datos.nombre, description: datos.descripcion ?? "",
    category: datos.categoria, price: datos.precio, stock: datos.stock,
    imageUrl: datos.imagen || null, brand: datos.marca ?? "",
  };
}

async function obtenerTrabajador(id: number) {
  const datos = (await apiGet<UsuarioApi[]>("/api/trabajadores", tokenSesion())).find((fila) => fila.id === id);
  if (!datos) throw new ApiError(404, "Trabajador no encontrado.");
  return usuario(datos, "Trabajador");
}

function imagenEnBase64(archivo: File): Promise<string> {
  if (archivo.size > 2 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(archivo.type)) {
    throw new ServiceError("INVALID_IMAGE", "Selecciona una imagen JPG, PNG, WebP o GIF de hasta 2 MB.");
  }

  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(String(lector.result));
    lector.onerror = () => reject(new ServiceError("INVALID_IMAGE", "No se pudo leer la imagen."));
    lector.readAsDataURL(archivo);
  });
}

export const apiServices: Services = {
  authentication: {
    async signIn({ mail, password }) {
      const sesion = await apiPost<SesionApi>("/api/auth/login", { correo: mail, contrasena: password });
      return {
        id: sesion.id, name: sesion.nombres, lastName: sesion.apellidos, mail: sesion.correo,
        role: sesion.rol, hasToChangePassword: sesion.debeCambiarContrasena,
        token: sesion.token, tokenExpiration: sesion.expira,
      };
    },
    async signOut() {
      // El JWT de Dumbo se descarta al limpiar la sesión de la interfaz.
    },
    async changePassword({ oldPassword, newPassword }, token) {
      await apiPost("/api/auth/cambiar-contrasena", {
        contrasenaActual: oldPassword, contrasenaNueva: newPassword,
      }, token);
    },
    async requestPasswordReset({ mail }) {
      const resultado = await apiPost<{ mensaje: string }>("/api/auth/recuperar-contrasena", { correo: mail });
      return { message: resultado.mensaje };
    },
    async resetPassword({ mail, token, newPassword }) {
      await apiPost("/api/auth/restablecer-contrasena", { correo: mail, token, contrasenaNueva: newPassword });
    },
  },
  customers: {
    async list() {
      const datos = await apiGet<UsuarioApi[] | { mensaje: string }>("/api/clientes", tokenSesion());
      return Array.isArray(datos) ? datos.map((fila) => usuario(fila, "Cliente")) : [];
    },
    async register(input) {
      await apiPost("/api/auth/registro", contacto(input));
      return { mail: input.mail };
    },
    async registerByEmployee(input) {
      const creado = await apiPost<UsuarioApi>("/api/clientes", contacto(input), tokenSesion());
      return usuario(creado, "Cliente");
    },
  },
  employees: {
    async list() {
      const datos = await apiGet<UsuarioApi[]>("/api/trabajadores", tokenSesion());
      return datos.map((fila) => usuario(fila, "Trabajador"));
    },
    async create(input) {
      const creado = await apiPost<UsuarioApi>("/api/trabajadores", contacto(input), tokenSesion());
      return usuario(creado, "Trabajador");
    },
    async update(id, input) {
      await apiPut(`/api/trabajadores/${id}`, contacto(input), tokenSesion());
      return obtenerTrabajador(id);
    },
    async changeStatus(id, { isEnabled }) {
      await apiPatch(`/api/trabajadores/${id}/estado`, { habilitado: isEnabled }, tokenSesion());
      return obtenerTrabajador(id);
    },
  },
  products: {
    async list() {
      return (await apiGet<ProductoApi[]>("/api/productos")).map(producto);
    },
    async create(input) {
      const imagen = input.image ? await imagenEnBase64(input.image) : null;
      const creado = await apiPost<ProductoApi>("/api/productos", {
        codigo: input.code, nombre: input.name, categoria: input.category, descripcion: input.description,
        marca: input.brand, precio: input.price, stock: input.stock, imagen,
      }, tokenSesion());
      return producto(creado);
    },
    async importProducts({ file }) {
      const datos = new FormData();
      datos.append("archivo", file);
      const resultado = await apiPost<ImportacionApi>("/api/productos/importar", datos, tokenSesion());
      return {
        registeredCount: resultado.registrados,
        rejectedRows: resultado.errores.map(({ fila, motivos }) => ({ rowNumber: fila, messages: motivos })),
      };
    },
  },
};
