import type { Product } from "@/types/product";
import type { Role } from "@/types/role";
import type { Session } from "@/types/session";
import type { Customer, Employee, UserContact } from "@/types/users";

/* ---------- Cómo envía y recibe los datos el backend (.NET) ---------- */

export interface LoginDto {
  id: number;
  nombres: string;
  apellidos: string;
  correo: string;
  rol: Role;
  debeCambiarContrasena: boolean;
  token: string;
  expira: string;
}

export interface PersonaDto {
  id: number;
  nombres: string;
  apellidos: string;
  telefono: string;
  correo: string;
  habilitado: boolean;
}

export interface ContactoDto {
  nombres: string;
  apellidos: string;
  telefono: string;
  correo: string;
}

export interface ProductoDto {
  id: number;
  codigo: string;
  nombre: string;
  categoria: string;
  descripcion: string | null;
  marca: string | null;
  imagen: string | null;
  precio: number;
  stock: number;
}

export interface MensajeDto {
  mensaje: string;
}

/* ---------- Traducciones ---------- */

export function aSesion(d: LoginDto): Session {
  return {
    id: d.id,
    name: d.nombres,
    lastName: d.apellidos,
    mail: d.correo,
    role: d.rol,
    hasToChangePassword: d.debeCambiarContrasena,
    token: d.token,
    tokenExpiration: d.expira,
  };
}

export function aContactoDto(c: UserContact): ContactoDto {
  return { nombres: c.name, apellidos: c.lastName, telefono: c.phone, correo: c.mail };
}

export function aTrabajador(d: PersonaDto): Employee {
  return {
    id: d.id,
    name: d.nombres,
    lastName: d.apellidos,
    phone: d.telefono,
    mail: d.correo,
    role: "Trabajador",
    isEnabled: d.habilitado,
  };
}

export function aCliente(d: PersonaDto): Customer {
  return {
    id: d.id,
    name: d.nombres,
    lastName: d.apellidos,
    phone: d.telefono,
    mail: d.correo,
    role: "Cliente",
    isEnabled: d.habilitado,
  };
}

export function aProducto(d: ProductoDto): Product {
  return {
    id: d.id,
    code: d.codigo,
    name: d.nombre,
    category: d.categoria,
    description: d.descripcion ?? "",
    brand: d.marca ?? "",
    imageUrl: d.imagen,
    price: d.precio,
    stock: d.stock,
  };
}