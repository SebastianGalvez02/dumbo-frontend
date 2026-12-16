"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { services } from "@/services";
import type { CartItem } from "@/types/cart";
import { mensajeDeServicio } from "@/utils/mensaje-error";
import { Alerta } from "@/components/formulario";
import { EstadoVacio } from "@/components/EstadoVacio";
import { Icon } from "@/components/Icon";
import { formatoPrecio } from "@/utils/formato-precio";

export function MiCarrito() {
  const [items, setItems] = useState<CartItem[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;
    services.cart
      .list()
      .then((lista) => {
        if (activo) setItems(lista);
      })
      .catch((err: unknown) => {
        if (activo) setError(mensajeDeServicio(err));
      });
    return () => {
      activo = false;
    };
  }, []);

  if (error) return <Alerta tipo="error">{error}</Alerta>;
  if (items === null) return <p className="table-message">Cargando tu carrito...</p>;
  if (items.length === 0) {
    return (
      <EstadoVacio
        icono="cart"
        titulo="Tu carrito está vacío"
        descripcion="Aquí verás los productos que agregues desde el catálogo."
      />
    );
  }

  const total = items.reduce((suma, item) => suma + item.product.price * item.quantity, 0);

  return (
    <div className="panel table-panel">
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Producto</th>
              <th>Precio unitario</th>
              <th>Cantidad</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {items.map(({ product, quantity }) => (
              <tr key={product.code}>
                <td>
                  <div className="cart-product">
                    <span className="cart-thumb">
                      {product.imageUrl ? (
                        <Image src={product.imageUrl} alt="" fill unoptimized className="product-photo" />
                      ) : (
                        <Icon name="box" />
                      )}
                    </span>
                    <div>
                      <strong>{product.name}</strong>
                      <small>{product.brand}</small>
                    </div>
                  </div>
                </td>
                <td>{formatoPrecio.format(product.price)}</td>
                <td>{quantity}</td>
                <td>
                  <strong>{formatoPrecio.format(product.price * quantity)}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="cart-total">
        <span>Total</span>
        <strong>{formatoPrecio.format(total)}</strong>
      </div>
    </div>
  );
}