"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Alerta, Campo } from "@/components/formulario";
import { ConfirmModal } from "@/components/ConfirmModal";
import {
  esTelefonoValido as isValidPhone,
  formatearTelefono as formatPhone,
  MENSAJE_TELEFONO as INVALID_PHONE_MESSAGE,
} from "@/lib/validaciones";
import { services } from "@/services";
import type { CustomerRegistration, RegisterCustomerInput } from "@/types/users";
import { mensajeDeServicio as getServiceErrorMessage } from "@/utils/mensaje-error";

type RegistrationMode = "self" | "employee";

interface CustomerRegistrationFormProps {
  mode: RegistrationMode;
  /** Si se entrega, se llama al registrar (en vez de mostrar el aviso interno). */
  onRegistered?: (result: CustomerRegistration) => void;
  /** Si se entrega, se muestra un botón "Cancelar" (por ejemplo, dentro de una ventana). */
  onCancel?: () => void;
}

export function CustomerRegistrationForm({ mode, onRegistered, onCancel }: CustomerRegistrationFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState("");
  const [registered, setRegistered] = useState<CustomerRegistration | null>(null);
  const [pendingInput, setPendingInput] = useState<RegisterCustomerInput | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSelfRegistration = mode === "self";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const readField = (field: keyof RegisterCustomerInput) =>
      String(formData.get(field) ?? "").trim();

    const name = readField("name");
    const lastName = readField("lastName");
    const phone = readField("phone");
    const mail = readField("mail");

    setError("");
    setRegistered(null);

    if (!name || !lastName || !phone || !mail) {
      setError("Completa todos los campos obligatorios.");
      return;
    }
    if (!isValidPhone(phone)) {
      setError(INVALID_PHONE_MESSAGE);
      return;
    }

    // Se pide confirmación con la ventana del diseño antes de registrar.
    setPendingInput({ name, lastName, phone: formatPhone(phone), mail });
  }

  async function confirmRegistration() {
    if (!pendingInput) return;
    setIsSubmitting(true);

    try {
      const result = isSelfRegistration
        ? await services.customers.register(pendingInput)
        : await services.customers.registerByEmployee(pendingInput);

      formRef.current?.reset();
      if (onRegistered) onRegistered(result);
      else setRegistered(result);
    } catch (error) {
      setError(getServiceErrorMessage(error));
    } finally {
      setPendingInput(null);
      setIsSubmitting(false);
    }
  }

  if (isSelfRegistration && registered) {
    return (
      <div className="grid gap-4">
        <Alerta tipo={registered.mailSent ? "exito" : "error"}>
          Cuenta creada para {registered.customer.mail}.
        </Alerta>
        <p className="text-sm text-(--muted)">
          {registered.mailSent
            ? "Te enviamos un correo con tu contraseña inicial. El sistema te pedirá cambiarla la primera vez que ingreses."
            : registered.message}
        </p>
        {registered.mailSent ? (
          <Link href="/login" className="btn btn-primary btn-wide">
            Ir a iniciar sesión
          </Link>
        ) : (
          <Link href="/recuperar-contrasena" className="btn btn-primary btn-wide">
            Recuperar contraseña
          </Link>
        )}
      </div>
    );
  }

  const submitLabel = isSubmitting
    ? "Registrando..."
    : isSelfRegistration
      ? "Crear cuenta"
      : "Registrar cliente";

  return (
    <>
      <form ref={formRef} className="grid gap-4" onSubmit={handleSubmit}>
        <fieldset className="grid gap-4 sm:grid-cols-2" disabled={isSubmitting}>
          <Campo etiqueta="Nombres" icono="users" name="name" autoComplete="given-name" required />
          <Campo etiqueta="Apellidos" icono="users" name="lastName" autoComplete="family-name" required />
          <Campo
            etiqueta="Teléfono"
            icono="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+56 9 1234 5678"
            required
          />
          <Campo
            etiqueta="Correo electrónico"
            icono="mail"
            name="mail"
            type="email"
            autoComplete="email"
            placeholder="tu@correo.cl"
            required
          />
        </fieldset>

        {error && <Alerta tipo="error">{error}</Alerta>}
        {registered && (
          <Alerta tipo={registered.mailSent ? "exito" : "error"}>
            {registered.mailSent
              ? `Cliente registrado con el correo ${registered.customer.mail}. El sistema le pedirá cambiar su contraseña inicial cuando inicie sesión.`
              : registered.message}
          </Alerta>
        )}

        {!isSelfRegistration && (
          <p className="text-sm text-(--muted)">
            La contraseña inicial (primer nombre y primer apellido, sin tildes) se
            enviará al correo del cliente.
          </p>
        )}

        {onCancel ? (
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={isSubmitting}>
              Cancelar
            </button>
            <button className="btn btn-primary" type="submit" disabled={isSubmitting}>
              {submitLabel}
            </button>
          </div>
        ) : (
          <button className="btn btn-primary justify-self-start" type="submit" disabled={isSubmitting}>
            {submitLabel}
          </button>
        )}
      </form>

      {pendingInput && (
        <ConfirmModal
          detalle={
            isSelfRegistration
              ? "Se creará tu cuenta de cliente con los datos ingresados."
              : "Se creará una nueva cuenta de cliente con los datos ingresados."
          }
          procesando={isSubmitting}
          onCancelar={() => setPendingInput(null)}
          onConfirmar={confirmRegistration}
        />
      )}
    </>
  );
}
