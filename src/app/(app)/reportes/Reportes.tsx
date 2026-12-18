"use client";

import { useEffect, useState, type FormEvent } from "react";
import { services } from "@/services";
import type { CategoryInventory, DailySales, ReportFilter, TopProduct } from "@/types/report";
import { formatoPrecio } from "@/utils/formato-precio";
import { mensajeDeServicio } from "@/utils/mensaje-error";
import { Alerta } from "@/components/formulario";
import {
  GraficoInventario,
  GraficoVentas,
  Indicador,
  TablaDatos,
  TopProductos,
  formatoNumero,
  type PuntoVenta,
} from "./graficos";

const DIA = 24 * 60 * 60 * 1000;
const MAX_DIAS = 90;

function fechaUtc(fecha: Date) {
  return fecha.toISOString().slice(0, 10);
}

// Por defecto, los últimos 30 días (igual que el backend).
function filtroInicial(): ReportFilter {
  const hoy = new Date();
  return { from: fechaUtc(new Date(hoy.getTime() - 29 * DIA)), to: fechaUtc(hoy) };
}

function validar({ from, to }: ReportFilter): string {
  if (!from || !to) return "Selecciona ambas fechas.";
  if (from > to) return "La fecha inicial no puede ser posterior a la final.";
  if ((Date.parse(to) - Date.parse(from)) / DIA >= MAX_DIAS) return `El período máximo es de ${MAX_DIAS} días.`;
  return "";
}

/** El período inmediatamente anterior, con la misma cantidad de días. */
function periodoAnterior({ from, to }: ReportFilter): ReportFilter {
  const dias = (Date.parse(to) - Date.parse(from)) / DIA + 1;
  return {
    from: fechaUtc(new Date(Date.parse(from) - dias * DIA)),
    to: fechaUtc(new Date(Date.parse(from) - DIA)),
  };
}

/** Agrega los días sin ventas (en $0) para que el eje X sea continuo. */
function completarDias(ventas: DailySales[], { from, to }: ReportFilter): PuntoVenta[] {
  const puntos: PuntoVenta[] = [];
  for (let t = Date.parse(from); t <= Date.parse(to); t += DIA) {
    const date = fechaUtc(new Date(t));
    const delDia = ventas.filter((v) => v.date === date);
    puntos.push({
      date,
      amount: delDia.reduce((s, v) => s + v.amount, 0),
      orders: delDia.reduce((s, v) => s + v.orders, 0),
    });
  }
  return puntos;
}

function totales(ventas: DailySales[]) {
  const monto = ventas.reduce((s, v) => s + v.amount, 0);
  const pedidos = ventas.reduce((s, v) => s + v.orders, 0);
  return { monto, pedidos, ticket: pedidos > 0 ? monto / pedidos : 0 };
}

interface Datos {
  filtro: ReportFilter;
  ventas: DailySales[];
  anteriores: DailySales[];
  productos: TopProduct[];
  inventario: CategoryInventory[];
}

export function Reportes() {
  const [inicial] = useState(filtroInicial);
  const [desde, setDesde] = useState(inicial.from);
  const [hasta, setHasta] = useState(inicial.to);
  const [filtro, setFiltro] = useState(inicial);
  const [datos, setDatos] = useState<Datos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [errorFiltro, setErrorFiltro] = useState("");

  // Se vuelve a consultar cada vez que se aplica un filtro nuevo.
  useEffect(() => {
    let activo = true;
    Promise.all([
      services.reports.sales(filtro),
      services.reports.sales(periodoAnterior(filtro)),
      services.reports.topProducts(filtro),
      services.reports.inventory(),
    ])
      .then(([ventas, anteriores, productos, inventario]) => {
        if (!activo) return;
        setDatos({ filtro, ventas, anteriores, productos, inventario });
        setCargando(false);
      })
      .catch((err: unknown) => {
        if (!activo) return;
        setError(mensajeDeServicio(err));
        setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [filtro]);

  function aplicar(e: FormEvent) {
    e.preventDefault();
    const nuevo = { from: desde, to: hasta };
    const mensaje = validar(nuevo);
    setErrorFiltro(mensaje);
    if (mensaje) return;
    setError("");
    setCargando(true);
    setFiltro(nuevo);
  }

  const actual = totales(datos?.ventas ?? []);
  const anterior = totales(datos?.anteriores ?? []);

  return (
    <section className="reports">
      <form className="panel report-filters" onSubmit={aplicar}>
        <label>
          Desde
          <input type="date" value={desde} max={hasta} onChange={(e) => setDesde(e.target.value)} />
        </label>
        <label>
          Hasta
          <input type="date" value={hasta} min={desde} onChange={(e) => setHasta(e.target.value)} />
        </label>
        <button type="submit" className="btn btn-primary" disabled={cargando}>
          {cargando ? "Cargando..." : "Aplicar"}
        </button>
      </form>

      {errorFiltro && <Alerta tipo="error">{errorFiltro}</Alerta>}
      {error && <Alerta tipo="error">{error}</Alerta>}
      {!datos && cargando && <p className="table-message">Cargando reportes...</p>}

      {datos && (
        // Al refiltrar se mantiene lo anterior atenuado, sin que la página salte.
        <div className={`report-layout ${cargando ? "is-loading" : ""}`}>
          <div className="report-stats">
            <Indicador
              etiqueta="Ventas totales"
              valor={formatoPrecio.format(actual.monto)}
              actual={actual.monto}
              anterior={anterior.monto}
            />
            <Indicador
              etiqueta="Pedidos pagados"
              valor={formatoNumero.format(actual.pedidos)}
              actual={actual.pedidos}
              anterior={anterior.pedidos}
            />
            <Indicador
              etiqueta="Ticket promedio"
              valor={formatoPrecio.format(Math.round(actual.ticket))}
              actual={actual.ticket}
              anterior={anterior.ticket}
            />
          </div>

          <article className="panel report-card">
            <header>
              <p className="report-eyebrow">Histórico de ventas</p>
              <h3>Tendencia de ventas</h3>
            </header>
            {actual.pedidos === 0 ? (
              <p className="table-message">No hay ventas pagadas en este período.</p>
            ) : (
              <GraficoVentas puntos={completarDias(datos.ventas, datos.filtro)} />
            )}
            <TablaDatos
              columnas={["Fecha", "Pedidos", "Importe"]}
              filas={datos.ventas.map((v) => [v.date, v.orders, formatoPrecio.format(v.amount)])}
            />
          </article>

          <article className="panel report-card">
            <header>
              <p className="report-eyebrow">Top productos</p>
              <h3>Más vendidos</h3>
            </header>
            {datos.productos.length === 0 ? (
              <p className="table-message">Sin ventas en este período.</p>
            ) : (
              <TopProductos productos={datos.productos} />
            )}
            <TablaDatos
              columnas={["#", "Producto", "Unidades", "Importe"]}
              filas={datos.productos.map((p, i) => [
                i + 1,
                p.name,
                formatoNumero.format(p.units),
                formatoPrecio.format(p.amount),
              ])}
            />
          </article>

          <article className="panel report-card report-full">
            <header>
              <p className="report-eyebrow">Inventario actual</p>
              <h3>Stock por categoría</h3>
            </header>
            {datos.inventario.length === 0 ? (
              <p className="table-message">No hay productos registrados.</p>
            ) : (
              <GraficoInventario categorias={datos.inventario} />
            )}
            <TablaDatos
              columnas={["Categoría", "Productos", "Stock disponible"]}
              filas={datos.inventario.map((c) => [
                c.category,
                formatoNumero.format(c.products),
                formatoNumero.format(c.stock),
              ])}
            />
          </article>
        </div>
      )}
    </section>
  );
}