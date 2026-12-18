import type { ProductService } from "@/services/contracts/product-service";
import { ServiceError } from "@/services/contracts/service-error";
import { request } from "./http";
import { aProducto, type ProductoDto } from "./mappers";

const TAMANO_MAXIMO_IMAGEN = 2 * 1024 * 1024; // 2 MB

interface ResultadoImportacionDto {
  registrados: number;
  errores: { fila: number; motivos: string[] }[];
}

/** El backend guarda la imagen como texto: se convierte el archivo a "data URL". */
function imagenATexto(archivo: File): Promise<string> {
  if (!archivo.type.startsWith("image/")) {
    return Promise.reject(new ServiceError("INVALID_FILE", "Selecciona un archivo de imagen."));
  }
  if (archivo.size > TAMANO_MAXIMO_IMAGEN) {
    return Promise.reject(new ServiceError("TOO_LARGE", "La imagen no puede superar los 2 MB."));
  }
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(String(lector.result));
    lector.onerror = () => reject(new ServiceError("INVALID_FILE", "No se pudo leer la imagen."));
    lector.readAsDataURL(archivo);
  });
}

export const apiProductService: ProductService = {
  async list() {
    const datos = await request<ProductoDto[]>("GET", "/api/productos");
    return datos.map(aProducto);
  },

  async create(input) {
    const imagen = input.image ? await imagenATexto(input.image) : null;
    const datos = await request<ProductoDto>("POST", "/api/productos", {
      body: {
        codigo: input.code,
        nombre: input.name,
        categoria: input.category,
        descripcion: input.description || null,
        marca: input.brand || null,
        imagen,
        precio: input.price,
        stock: input.stock,
      },
    });
    return aProducto(datos);
  },

  async importProducts({ file }) {
    const form = new FormData();
    form.append("archivo", file);
    const datos = await request<ResultadoImportacionDto>("POST", "/api/productos/importar", { form });
    return {
      registeredCount: datos.registrados,
      rejectedRows: datos.errores.map((e) => ({ rowNumber: e.fila, messages: e.motivos })),
    };
  },
};
