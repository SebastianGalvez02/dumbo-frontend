"use client";

import { useState, type PointerEvent } from "react";
import type { CategoryInventory, TopProduct } from "@/types/report";
import { formatoPrecio } from "@/utils/formato-precio";

export const formatoNumero = new Intl.NumberFormat("es-CL");
const formatoCompacto = new Intl.NumberFormat("es-CL", { notation: "compact", maximumFractionDigits: 1 });
const formatoDia = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "short", timeZone: "UTC" });
const formatoFechaLarga = new Intl.DateTimeFormat("es-CL", { dateStyle: "long", timeZone: "UTC" });

function fecha(dia: string) {
  return new Date(`${dia}T00:00:00Z`);
}

/** Redondea hacia arriba a un número "limpio" para el tope del eje (3.240 → 4.000). */
function maximoEje(valor: number) {
  if (valor <= 0) return 1000;
  const paso = 10 ** Math.floor(Math.log10(valor));
  return Math.ceil(valor / paso) * paso;
}

/* ---------- Tarjeta con variación respecto al período anterior ---------- */
export function Indicador({
  etiqueta,
  valor,
  actual,
  anterior,
}: {
  etiqueta: string;
  valor: string;
  actual: number;
  anterior: number;
}) {
  let texto = "";
  let clase = "";
  if (anterior > 0) {
    const cambio = ((actual - anterior) / anterior) * 100;
    const porcentaje = Math.abs(cambio).toLocaleString("es-CL", { maximumFractionDigits: 1 });
    if (cambio === 0) texto = "Sin cambios vs. período anterior";
    else {
      texto = `${cambio > 0 ? "↑" : "↓"} ${porcentaje}% vs. período anterior`;
      clase = cambio > 0 ? "up" : "down";
    }
  }

  return (
    <div className="panel report-stat">
      <span>{etiqueta}</span>
      <strong>{valor}</strong>
      {texto && <small className={`report-delta ${clase}`}>{texto}</small>}
    </div>
  );
}

/* ---------- Gráfico de área: ventas por día ---------- */
export interface PuntoVenta {
  date: string;
  amount: number;
  orders: number;
}

const ANCHO = 720;
const ALTO = 220;
const FRACCIONES = [1, 0.75, 0.5, 0.25, 0];

/** Elige hasta 6 fechas repartidas para el eje X (siempre incluye la primera y la última). */
function indicesEtiquetas(total: number, maximo = 6) {
  if (total <= maximo) return Array.from({ length: total }, (_, i) => i);
  const paso = Math.ceil((total - 1) / (maximo - 1));
  const indices: number[] = [];
  for (let i = 0; i < total - paso / 2; i += paso) indices.push(i);
  indices.push(total - 1);
  return indices;
}

export function GraficoVentas({ puntos }: { puntos: PuntoVenta[] }) {
  const [activo, setActivo] = useState<number | null>(null);

  const maximo = maximoEje(Math.max(0, ...puntos.map((p) => p.amount)));
  const x = (i: number) => (puntos.length === 1 ? ANCHO / 2 : (i / (puntos.length - 1)) * ANCHO);
  const y = (valor: number) => ALTO - (valor / maximo) * ALTO;

  const linea = puntos.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.amount)}`).join(" ");
  const area = `${linea} L${x(puntos.length - 1)},${ALTO} L${x(0)},${ALTO} Z`;

  // Sin el mouse encima, el punto marca el último día.
  const indice = activo ?? puntos.length - 1;
  const punto = puntos[indice];
  const izquierda = (x(indice) / ANCHO) * 100;
  const lado = izquierda > 70 ? "left" : izquierda < 30 ? "right" : "";

  function mover(e: PointerEvent<HTMLDivElement>) {
    const caja = e.currentTarget.getBoundingClientRect();
    const fraccion = (e.clientX - caja.left) / caja.width;
    setActivo(Math.min(puntos.length - 1, Math.max(0, Math.round(fraccion * (puntos.length - 1)))));
  }

  return (
    <div className="sales-chart">
      <div className="sales-chart-y" aria-hidden="true">
        {FRACCIONES.map((f) => (
          <span key={f} style={{ top: `${(1 - f) * 100}%` }}>
            {formatoCompacto.format(f * maximo)}
          </span>
        ))}
      </div>

      <div className="sales-chart-plot" onPointerMove={mover} onPointerLeave={() => setActivo(null)}>
        <svg
          viewBox={`0 0 ${ANCHO} ${ALTO}`}
          preserveAspectRatio="none"
          role="img"
          aria-label="Ventas por día del período. El detalle está en la tabla."
        >
          {FRACCIONES.map((f) => (
            <line
              key={f}
              className="chart-grid"
              x1={0}
              x2={ANCHO}
              y1={y(f * maximo)}
              y2={y(f * maximo)}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <path className="chart-area" d={area} />
          <path className="chart-line" d={linea} vectorEffect="non-scaling-stroke" />
          {activo !== null && (
            <line
              className="chart-crosshair"
              x1={x(activo)}
              x2={x(activo)}
              y1={0}
              y2={ALTO}
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>

        <span className="chart-dot" style={{ left: `${izquierda}%`, top: `${(y(punto.amount) / ALTO) * 100}%` }} />

        {activo !== null && (
          <div className={`chart-tooltip ${lado}`} style={{ left: `${izquierda}%` }}>
            <small>{formatoFechaLarga.format(fecha(punto.date))}</small>
            <strong>{formatoPrecio.format(punto.amount)}</strong>
            <small>
              {punto.orders} {punto.orders === 1 ? "pedido" : "pedidos"}
            </small>
          </div>
        )}
      </div>

      <div className="sales-chart-x" aria-hidden="true">
        {indicesEtiquetas(puntos.length).map((i) => (
          <span key={i} style={{ left: `${(x(i) / ANCHO) * 100}%` }}>
            {formatoDia.format(fecha(puntos[i].date))}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- Barras: productos más vendidos ---------- */
export function TopProductos({ productos }: { productos: TopProduct[] }) {
  const maximo = Math.max(1, ...productos.map((p) => p.units));

  return (
    <ol className="top-products">
      {productos.map((p, i) => (
        <li key={`${p.key}-${p.currency}`} title={`${p.name}: ${p.units} unidades · ${formatoPrecio.format(p.amount)}`}>
          <span className="top-rank">{String(i + 1).padStart(2, "0")}</span>
          <div className="top-body">
            <div className="top-label">
              <strong>{p.name}</strong>
              <span>{formatoNumero.format(p.units)} un.</span>
            </div>
            <div className="top-bar" style={{ width: `${(p.units / maximo) * 100}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ---------- Columnas: stock por categoría ---------- */
export function GraficoInventario({ categorias }: { categorias: CategoryInventory[] }) {
  const maximo = maximoEje(Math.max(0, ...categorias.map((c) => c.stock)));

  return (
    <div className="stock-chart" role="img" aria-label="Stock disponible por categoría. El detalle está en la tabla.">
      {categorias.map((c) => (
        <div
          className="stock-column"
          key={c.category}
          title={`${c.category}: ${c.stock} unidades en ${c.products} productos`}
        >
          <div className="stock-track">
            <span className="stock-value">{formatoNumero.format(c.stock)}</span>
            <div className="stock-bar" style={{ height: `${(c.stock / maximo) * 100}%` }} />
          </div>
          <span className="stock-label">{c.category}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- Vista de tabla (los mismos datos, accesibles sin el gráfico) ---------- */
export function TablaDatos({ columnas, filas }: { columnas: string[]; filas: (string | number)[][] }) {
  if (filas.length === 0) return null;

  return (
    <details className="report-table">
      <summary>Ver como tabla</summary>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {columnas.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((fila, i) => (
              <tr key={i}>
                {fila.map((celda, j) => (
                  <td key={j}>{celda}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}