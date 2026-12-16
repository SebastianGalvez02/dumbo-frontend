"use client";

import { useState } from "react";
import { services } from "@/services";
import type { Product } from "@/types/product";
import { mensajeDeServicio } from "@/utils/mensaje-error";
import { Icon } from "@/components/Icon";

interface AgregarAlCarritoProps {
  producto: Product;
  onResultado: (tipo: "exito" | "error", texto: string) => void;
}

export function AgregarAlCarrito({ producto, onResultado }: AgregarAlCarritoProps) {
  const [cantidad, setCantidad] = useState("1");
  const [enviando, setEnviando] = useState(false);
  const sinStock = producto.stock <= 0;

  function cambiarCantidad(valor: string) {
    if (valor === "") {
      setCantidad("");
      return;
    }
    const unidades = Math.trunc(Number(valor));
    setCantidad(String(Math.min(Math.max(unidades, 1), producto.stock)));
  }

  async function agregar() {
    setEnviando(true);
    try {
      await services.cart.add({ productCode: producto.code, quantity: Number(cantidad) });
      onResultado("exito", `${producto.name}: producto agregado al carrito correctamente.`);
      setCantidad("1");
    } catch (err) {
      onResultado("error", mensajeDeServicio(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="add-to-cart">
      <input
        type="number"
        min={1}
        max={producto.stock}
        step={1}
        value={cantidad}
        onChange={(e) => cambiarCantidad(e.target.value)}
        aria-label={`Cantidad de ${producto.name}`}
        disabled={sinStock || enviando}
      />
      <button type="button" className="btn btn-primary" onClick={agregar} disabled={sinStock || enviando|| cantidad === ""}>
        <Icon name="cart" /> {enviando ? "Agregando..." : "Agregar"}
      </button>
    </div>
  );
}