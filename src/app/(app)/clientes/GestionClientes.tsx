"use client";

import { useEffect, useState } from "react";
import { services } from "@/services";
import type { Customer, CustomerRegistration, UserContact } from "@/types/users";
import { mensajeDeServicio } from "@/utils/mensaje-error";
import { CustomerRegistrationForm } from "@/components/CustomerRegistrationForm";
import { Alerta } from "@/components/formulario";
import { Icon } from "@/components/Icon";
import { ConfirmModal } from "@/components/ConfirmModal";
import { useSession } from "@/hooks/use-session";
import { FormularioCliente } from "./FormularioCliente";

interface Edicion {
  cliente: Customer;
  valores: UserContact;
  error?: string;
}

/** Acción que espera confirmación ("¿Está seguro?"). */
type Accion =
  | { tipo: "editar"; cliente: Customer; valores: UserContact }
  | { tipo: "estado"; cliente: Customer };

function detalleDe(accion: Accion): string {
  if (accion.tipo === "editar") return "Se guardarán los cambios realizados al cliente.";
  const estado = accion.cliente.isEnabled ? "deshabilitada" : "habilitada";
  return `La cuenta de ${accion.cliente.name} ${accion.cliente.lastName} será ${estado}.`;
}

export function GestionClientes() {
  const [clientes, setClientes] = useState<Customer[] | null>(null);
  const [errorCarga, setErrorCarga] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [registrando, setRegistrando] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; error?: boolean } | null>(null);
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const [accion, setAccion] = useState<Accion | null>(null);
  const [procesando, setProcesando] = useState(false);
  const esAdministrador = useSession()?.role === "Administrador";

  // El aviso desaparece solo.
  useEffect(() => {
    if (!aviso) return;
    const temporizador = setTimeout(() => setAviso(null), 3500);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  // Carga inicial de la lista.
  useEffect(() => {
    let activo = true;
    services.customers
      .list()
      .then((lista) => {
        if (activo) setClientes(lista);
      })
      .catch((err: unknown) => {
        if (activo) setErrorCarga(mensajeDeServicio(err));
      });
    return () => {
      activo = false;
    };
  }, []);

  const texto = busqueda.trim().toLowerCase();
  const filtrados = (clientes ?? []).filter((c) =>
    `${c.name} ${c.lastName} ${c.mail} ${c.phone}`.toLowerCase().includes(texto),
  );

  function alRegistrar({ customer, mailSent, message }: CustomerRegistration) {
    setRegistrando(false);
    setClientes((lista) => [customer, ...(lista ?? [])]);
    setAviso(
      mailSent
        ? { texto: `Cliente registrado con el correo ${customer.mail}` }
        : { texto: message, error: true },
    );
  }

  async function confirmar() {
    if (!accion || procesando) return;
    setProcesando(true);
    try {
      const id = accion.cliente.id;
      const actualizado =
        accion.tipo === "editar"
          ? await services.customers.update(id, accion.valores)
          : await services.customers.changeStatus(id, { isEnabled: !accion.cliente.isEnabled });

      setClientes((lista) => (lista ?? []).map((c) => (c.id === id ? actualizado : c)));

      if (accion.tipo === "editar") {
        setAviso({ texto: "Cambios guardados correctamente" });
      } else {
        setAviso({ texto: actualizado.isEnabled ? "Cliente habilitado" : "Cliente deshabilitado" });
      }
    } catch (err) {
      const error = mensajeDeServicio(err);
      if (accion.tipo === "editar") {
        // Se vuelve al formulario sin perder lo escrito.
        setEdicion({ cliente: accion.cliente, valores: accion.valores, error });
      } else {
        setAviso({ texto: error, error: true });
      }
    } finally {
      setAccion(null);
      setProcesando(false);
    }
  }

  function cancelarConfirmacion() {
    if (accion?.tipo === "editar") {
      setEdicion({ cliente: accion.cliente, valores: accion.valores });
    }
    setAccion(null);
  }

  function contenido() {
    if (errorCarga) {
      return (
        <div className="p-6">
          <Alerta tipo="error">{errorCarga}</Alerta>
        </div>
      );
    }

    if (clientes === null) {
      return <p className="table-message">Cargando clientes...</p>;
    }

    if (filtrados.length === 0) {
      return (
        <div className="empty-state compact">
          <span>
            <Icon name="users" size={30} />
          </span>
          <h2>No hay clientes para mostrar</h2>
          <p>Prueba con otra búsqueda o registra una nueva cuenta.</p>
        </div>
      );
    }

    return (
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Teléfono</th>
              <th>Correo electrónico</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtrados.map((c) => (
              <tr key={c.id}>
                <td>
                  <div className="person-cell">
                    <span>{c.name.charAt(0)}</span>
                    <div>
                      <strong>
                        {c.name} {c.lastName}
                      </strong>
                      <small>ID #{String(c.id).padStart(4, "0")}</small>
                    </div>
                  </div>
                </td>
                <td>{c.phone}</td>
                <td>{c.mail}</td>
                <td>
                  <span className={`status ${c.isEnabled ? "" : "disabled"}`}>
                    {c.isEnabled ? "Habilitado" : "Deshabilitado"}
                  </span>
                </td>
                <td>
                  <div className="row-actions">
                    <button type="button" onClick={() => setEdicion({ cliente: c, valores: c })}>
                      <Icon name="edit" size={17} /> Editar
                    </button>
                    {!esAdministrador && (
                      <button
                        type="button"
                        className={c.isEnabled ? "danger-text" : ""}
                        onClick={() => setAccion({ tipo: "estado", cliente: c })}
                      >
                        {c.isEnabled ? "Deshabilitar" : "Habilitar"}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <>
      <div className="panel table-panel">
        <div className="table-toolbar">
          <div className="search-box">
            <Icon name="search" />
            <input
              placeholder="Buscar clientes..."
              aria-label="Buscar clientes"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          {!esAdministrador && (
            <button type="button" className="btn btn-primary" onClick={() => setRegistrando(true)}>
              <Icon name="plus" /> Registrar cliente
            </button>
          )}
        </div>

        {contenido()}
      </div>

      {registrando && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="titulo-registro-cliente">
          <div className="person-modal">
            <div className="modal-title">
              <div>
                <p className="eyebrow">Nueva cuenta</p>
                <h2 id="titulo-registro-cliente">Registrar cliente</h2>
              </div>
              <button type="button" className="icon-btn" onClick={() => setRegistrando(false)} aria-label="Cerrar">
                <Icon name="close" />
              </button>
            </div>
            <CustomerRegistrationForm
              mode="employee"
              onRegistered={alRegistrar}
              onCancel={() => setRegistrando(false)}
            />
          </div>
        </div>
      )}

      {edicion && (
        <FormularioCliente
          valores={edicion.valores}
          error={edicion.error}
          puedeEditarCorreo={esAdministrador}
          onCancelar={() => setEdicion(null)}
          onGuardar={(valores) => {
            setAccion({ tipo: "editar", cliente: edicion.cliente, valores });
            setEdicion(null);
          }}
        />
      )}

      {accion && (
        <ConfirmModal
          detalle={detalleDe(accion)}
          procesando={procesando}
          onConfirmar={confirmar}
          onCancelar={cancelarConfirmacion}
        />
      )}

      {aviso && (
        <div className={`toast ${aviso.error ? "danger" : ""}`} role="status">
          {aviso.texto}
        </div>
      )}
    </>
  );
}
