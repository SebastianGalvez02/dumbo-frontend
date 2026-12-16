"use client";

import { useEffect } from "react";
import Image from "next/image";
import type { Product } from "@/types/product";
import { formatoPrecio } from "@/utils/formato-precio";
import { Icon } from "@/components/Icon";
import { AgregarAlCarrito } from "./AgregarAlCarrito";

interface DetalleProductoProps {
  producto: Product;
  esCliente: boolean;
  onCerrar: () => void;
  onResultado: (tipo: "exito" | "error", texto: string) => void;
}

export function DetalleProducto({ producto, esCliente, onCerrar, onResultado }: DetalleProductoProps) {
  // La tecla Escape cierra la ventana.
  useEffect(() => {
    function alPresionarTecla(e: KeyboardEvent) {
      if (e.key === "Escape") onCerrar();
    }
    window.addEventListener("keydown", alPresionarTecla);
    return () => window.removeEventListener("keydown", alPresionarTecla);
  }, [onCerrar]);

  const disponible = producto.stock > 0;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-detalle-producto"
      // Un clic en el fondo oscuro (fuera de la ventana) también la cierra.
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
    >
      <article className="product-modal">
        <button type="button" className="icon-btn modal-close" onClick={onCerrar} aria-label="Cerrar">
          <Icon name="close" />
        </button>

        <div className="product-modal-image">
          {producto.imageUrl ? (
            <Image src={producto.imageUrl} alt={producto.name} fill unoptimized className="product-photo" />
          ) : (
            <span className="product-placeholder">
              <Icon name="box" size={56} />
            </span>
          )}
          <span className={`stock-badge ${disponible ? "" : "out"}`}>
            {disponible ? "Disponible" : "Sin stock"}
          </span>
        </div>

        <div className="product-modal-info">
          <span className="product-category">{producto.category}</span>
          <h2 id="titulo-detalle-producto">{producto.name}</h2>
          <strong className="product-modal-price">{formatoPrecio.format(producto.price)}</strong>

          <p>{producto.description || "Este producto no tiene descripción."}</p>

          <dl className="product-specs">
            <dt>Marca</dt>
            <dd>{producto.brand || "Sin marca"}</dd>
            <dt>Stock</dt>
            <dd>{disponible ? `${producto.stock} unidades` : "Sin stock"}</dd>
          </dl>

          {/* 🛒 */}
          {esCliente && <AgregarAlCarrito producto={producto} onResultado={onResultado} />}
        </div>
      </article>
    </div>
  );
}