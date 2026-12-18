"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { Alerta } from "@/components/formulario";
import type { UserContact } from "@/types/users";
import { esTelefonoValido, formatearTelefono, MENSAJE_TELEFONO } from "@/lib/validaciones";

interface FormularioClienteProps {
  valores: UserContact;
  error?: string;
  puedeEditarCorreo: boolean;
  onCancelar: () => void;
  onGuardar: (valores: UserContact) => void;
}

export function FormularioCliente({ valores, error, puedeEditarCorreo, onCancelar, onGuardar }: FormularioClienteProps) {
  const [errorLocal, setErrorLocal] = useState("");
  const mensajeError = errorLocal || error;

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const leer = (campo: string) => String(datos.get(campo) ?? "").trim();

    const telefono = leer("phone");
    if (!esTelefonoValido(telefono)) {
      setErrorLocal(MENSAJE_TELEFONO);
      return;
    }

    setErrorLocal("");
    onGuardar({
      name: leer("name"),
      lastName: leer("lastName"),
      phone: formatearTelefono(telefono),
      mail: leer("mail"),
    });
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="titulo-editar-cliente">
      <form className="person-modal" onSubmit={alEnviar}>
        <div className="modal-title">
          <div>
            <p className="eyebrow">Editar datos</p>
            <h2 id="titulo-editar-cliente">Editar cliente</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onCancelar} aria-label="Cerrar">
            <Icon name="close" />
          </button>
        </div>

        <div className="form-grid">
          <label>
            Nombres
            <input name="name" defaultValue={valores.name} required />
          </label>
          <label>
            Apellidos
            <input name="lastName" defaultValue={valores.lastName} required />
          </label>
          <label>
            Teléfono
            <input
              name="phone"
              type="tel"
              inputMode="tel"
              placeholder="+56 9 1234 5678"
              defaultValue={valores.phone}
              required
            />
          </label>
          <label>
            Correo electrónico
            <input name="mail" type="email" defaultValue={valores.mail} readOnly={!puedeEditarCorreo} required />
          </label>
        </div>

        <div className="protected-field">
          <Icon name="lock" size={17} />
          La contraseña no puede editarse desde esta sección.
        </div>

        {!puedeEditarCorreo && (
          <div className="protected-field">
            <Icon name="lock" size={17} />
            Solo un administrador puede modificar el correo del cliente.
          </div>
        )}

        {mensajeError && <Alerta tipo="error">{mensajeError}</Alerta>}

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancelar}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary">
            Guardar cambios
          </button>
        </div>
      </form>
    </div>
  );
}