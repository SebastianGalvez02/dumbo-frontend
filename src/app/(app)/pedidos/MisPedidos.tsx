"use client";

import { useEffect, useState } from "react";
import { services } from "@/services";
import type { Order } from "@/types/order";
import { formatoPrecio } from "@/utils/formato-precio";
import { mensajeDeServicio } from "@/utils/mensaje-error";
import { Alerta } from "@/components/formulario";
import { EstadoVacio } from "@/components/EstadoVacio";
import { conciliarPedidos } from "@/lib/pedidos";
import Image from "next/image";
import { Icon } from "@/components/Icon";

const formatoFecha = new Intl.DateTimeFormat("es-CL", { dateStyle: "medium", timeStyle: "short" });

export function MisPedidos() {
  const [pedidos, setPedidos] = useState<Order[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;
    function cargar() {
      conciliarPedidos()
        .catch(() => undefined)
        .then(() => services.orders.list())
        .then((lista) => {
          if (activo) setPedidos(lista.filter((p) => p.status === "Pagado"));
        })
        .catch((err: unknown) => {
          if (activo) setError(mensajeDeServicio(err));
        });
    }

    cargar();
    window.addEventListener("focus", cargar);
    return () => {
      activo = false;
      window.removeEventListener("focus", cargar);
    };
  }, []);

  if (error) return <Alerta tipo="error">{error}</Alerta>;
  if (pedidos === null) return <p className="table-message">Cargando tus pedidos...</p>;
  if (pedidos.length === 0) {
    return (
      <EstadoVacio
        icono="file"
        titulo="Aún no tienes compras pagadas"
        descripcion="Cuando pagues tu carrito con Mercado Pago, tus pedidos aparecerán aquí."
      />
    );
  }

  return (
    <div className="orders-list">
      {pedidos.map((pedido) => (
        <article className="panel order-card" key={pedido.id}>
          <small className="order-date">{formatoFecha.format(new Date(pedido.createdAt))}</small>

          <ul className="order-items">
            {pedido.items.map((item) => (
              <li key={item.productCode}>
                <div className="cart-product">
                  <span className="cart-thumb">
                    {item.imageUrl ? (
                      <Image src={item.imageUrl} alt="" fill unoptimized className="product-photo" />
                    ) : (
                      <Icon name="box" />
                    )}
                  </span>
                  <div>
                    <strong>{item.productName}</strong>
                    <small>
                      {item.quantity} × {formatoPrecio.format(item.unitPrice)}
                    </small>
                  </div>
                </div>
                <span>{formatoPrecio.format(item.unitPrice * item.quantity)}</span>
              </li>
            ))}
          </ul>

          <footer className="order-footer">
            <div className="order-total">
              <span>Total</span>
              <strong>{formatoPrecio.format(pedido.total)}</strong>
            </div>
          </footer>
        </article>
      ))}
    </div>
  );
}