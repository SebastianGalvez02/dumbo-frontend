
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EstadoVacio } from "@/components/EstadoVacio";
import { Alerta } from "@/components/formulario";
import { useSession } from "@/hooks/use-session";
import { cargarCarrito, consultarPedido, crearPedido, eliminarDelCarrito, pagarPedido, type Pedido } from "@/services/checkout-api";
import { mensajeDeServicio } from "@/utils/mensaje-error";

const moneda = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });
type Item = Awaited<ReturnType<typeof cargarCarrito>>[number];

export function CarritoApi() {
  const sesion = useSession();
  const [items, setItems] = useState<Item[] | null>(null);
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const claveCompra = useRef<string | null>(null);
  const clavePedido = sesion ? `dumbo:pago:${sesion.id}` : null;

  useEffect(() => {
    if (!clavePedido) return;
    let activo = true;
    cargarCarrito().then((resultado) => {
      if (activo) setItems(resultado);
    }).catch((err: unknown) => {
      if (activo) setError(mensajeDeServicio(err));
    });
    const guardado = Number(sessionStorage.getItem(clavePedido));
    if (Number.isSafeInteger(guardado) && guardado > 0) {
      consultarPedido(guardado).then((resultado) => {
        if (activo) setPedido(resultado);
      }).catch((err: unknown) => {
        if (activo) setError(mensajeDeServicio(err));
      });
    }
    return () => { activo = false; };
  }, [clavePedido]);

  async function ejecutar(accion: () => Promise<void>) {
    setOcupado(true);
    setError("");
    try {
      await accion();
    } catch (err) {
      setError(mensajeDeServicio(err));
    } finally {
      setOcupado(false);
    }
  }

  async function iniciarPago() {
    let actual = pedido;
    if (actual?.estado !== "Pendiente") {
      claveCompra.current ??= crypto.randomUUID();
      actual = await crearPedido(claveCompra.current);
      setPedido(actual);
      if (clavePedido) sessionStorage.setItem(clavePedido, String(actual.id));
      claveCompra.current = null;
      setItems(await cargarCarrito());
    }
    const resultado = await pagarPedido(actual.id);
    setPedido(resultado);
    if (resultado.pago?.estado === "Pendiente" && resultado.pago.checkoutUrl) {
      window.location.assign(resultado.pago.checkoutUrl);
    }
  }

  if (!sesion) return <Link className="btn btn-primary" href="/login">Inicia sesión para ver tu carrito</Link>;

  return (
    <section className="grid gap-4">
      {error && <Alerta tipo="error">{error}</Alerta>}
      {items === null && !error && <p className="table-message">Cargando carrito...</p>}
      {items?.length === 0 && !pedido && (
        <EstadoVacio icono="cart" titulo="Tu carrito está vacío" descripcion="Agrega productos desde el catálogo." />
      )}
      {items && items.length > 0 && (
        <div className="panel form-panel">
          <ul className="grid gap-3">
            {items.map(({ producto: item, cantidad }) => (
              <li className="flex flex-wrap items-center justify-between gap-3" key={item.code}>
                <span>{item.name} · {cantidad} · {moneda.format(item.price * cantidad)}</span>
                <button className="btn btn-secondary" disabled={ocupado} onClick={() => void ejecutar(async () => {
                  await eliminarDelCarrito(item.code);
                  setItems(await cargarCarrito());
                })}>Quitar</button>
              </li>
            ))}
          </ul>
          <p><strong>Total del carrito</strong> {moneda.format(items.reduce((total, item) => total + item.producto.price * item.cantidad, 0))}</p>
        </div>
      )}
      {pedido && (
        <div className="panel form-panel grid gap-3">
          <h2>Pedido {pedido.id}</h2>
          <p>{pedido.estado} · {moneda.format(pedido.total)}</p>
          {pedido.pago && <p>Pago {pedido.pago.estado.toLowerCase()}{pedido.pago.ordenMercadoPagoId && ` · ${pedido.pago.ordenMercadoPagoId}`}</p>}
          <div className="flex flex-wrap gap-2">
            {pedido.pago?.checkoutUrl && (
              <a className="btn btn-primary" href={pedido.pago.checkoutUrl} target="_blank" rel="noreferrer">
                Abrir Mercado Pago
              </a>
            )}
            {pedido.estado === "Pendiente" && (
              <button className="btn btn-secondary" disabled={ocupado}
                onClick={() => void ejecutar(async () => setPedido(await consultarPedido(pedido.id)))}>
                Actualizar estado
              </button>
            )}
          </div>
        </div>
      )}
      {(pedido?.estado === "Pendiente" || Boolean(items?.length)) && !pedido?.pago?.checkoutUrl && (
        <button className="btn btn-primary justify-self-start" disabled={ocupado}
          onClick={() => void ejecutar(iniciarPago)}>
          {ocupado ? "Preparando pago..." : "Pagar con Mercado Pago"}
        </button>
      )}
    </section>
  );
}
