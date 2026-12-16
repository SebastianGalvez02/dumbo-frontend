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
import { ConfirmModal } from "@/components/ConfirmModal";

export function MiCarrito() {
  const [items, setItems] = useState<CartItem[] | null>(null);
  const [error, setError] = useState("");
  const [porEliminar, setPorEliminar] = useState<CartItem | null>(null);
  const [cantidad, setCantidad] = useState("1");
  const [procesando, setProcesando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState("");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    if (!aviso) return;
    const temporizador = setTimeout(() => setAviso(""), 4000);
    return () => clearTimeout(temporizador);
  }, [aviso]);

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

  function pedirEliminar(item: CartItem) {
    setCantidad("1");
    setErrorEliminar("");
    setPorEliminar(item);
  }

  function cambiarCantidad(valor: string) {
    if (!porEliminar) return;
    if (valor === "") {
      setCantidad("");
      return;
    }
    const unidades = Math.trunc(Number(valor));
    setCantidad(String(Math.min(Math.max(unidades, 1), porEliminar.quantity)));
  }

  async function eliminar() {
    if (!porEliminar || procesando) return;
    const unidades = Number(cantidad);
    if (!Number.isInteger(unidades) || unidades < 1 || unidades > porEliminar.quantity) {
      setErrorEliminar(`Ingresa una cantidad entre 1 y ${porEliminar.quantity}.`);
      return;
    }

    setProcesando(true);
    setErrorEliminar("");
    try {
      await services.cart.remove(porEliminar.product.code, unidades);
      setAviso(`${porEliminar.product.name}: producto eliminado del carrito correctamente.`);
      setItems(await services.cart.list());
    } catch (err) {
      setErrorEliminar(mensajeDeServicio(err));
    } finally {
      setPorEliminar(null);
      setProcesando(false);
    }
  }

  if (error) return <Alerta tipo="error">{error}</Alerta>;
  if (items === null) return <p className="table-message">Cargando tu carrito...</p>;
  const mensajeAviso = aviso && (
    <div className="cart-toast" role="status">
      <Alerta tipo="exito">{aviso}</Alerta>
    </div>
  );

  if (items.length === 0) {
    return (
      <>
        <EstadoVacio
          icono="cart"
          titulo="Tu carrito está vacío"
          descripcion="Aquí verás los productos que agregues desde el catálogo."
        />
        {mensajeAviso}
      </>
    );
  }

  const total = items.reduce((suma, item) => suma + item.product.price * item.quantity, 0);

  return (
    <div className="panel table-panel">
      {errorEliminar && !porEliminar && <Alerta tipo="error">{errorEliminar}</Alerta>}
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Producto</th>
              <th>Precio unitario</th>
              <th>Cantidad</th>
              <th>Subtotal</th>
              <th>Acciones</th>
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
                <td>
                  <div className="row-actions">
                    <button
                      type="button"
                      className="danger-text"
                      onClick={() => pedirEliminar({ product, quantity })}
                    >
                      Eliminar
                    </button>
                  </div>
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
      {porEliminar && (
        <ConfirmModal
          detalle={
            porEliminar.quantity > 1
              ? `Tienes ${porEliminar.quantity} unidades de "${porEliminar.product.name}". ¿Cuántas quieres eliminar?`
              : `Se eliminará "${porEliminar.product.name}" de tu carrito.`
          }
          procesando={procesando}
          onConfirmar={eliminar}
          onCancelar={() => {
            setPorEliminar(null);
            setErrorEliminar("");
          }}
        >
          {porEliminar.quantity > 1 && (
            <div className="add-to-cart">
              <input
                type="number"
                min={1}
                max={porEliminar.quantity}
                step={1}
                value={cantidad}
                onChange={(e) => cambiarCantidad(e.target.value)}
                aria-label="Cantidad a eliminar"
                disabled={procesando}
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setCantidad(String(porEliminar.quantity))}
                disabled={procesando}
              >
                Todas ({porEliminar.quantity})
              </button>
            </div>
          )}
          {errorEliminar && <Alerta tipo="error">{errorEliminar}</Alerta>}
        </ConfirmModal>
      )}
      {mensajeAviso}
    </div>
  );
}