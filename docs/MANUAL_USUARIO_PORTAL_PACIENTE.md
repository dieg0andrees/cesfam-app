# Manual de Usuario — Módulo Portal de Pacientes (`cesfam-app`)

**Versión:** 1.0  
**Sistema:** CESFAM • Gestión Clínica y Portal Paciente  
**Destinatarios:** Pacientes inscritos en el CESFAM, Personal de Secretaría / SOME y Administradores del sistema.

---

## Tabla de Contenidos

1. [Introducción y Alcance](#1-introducción-y-alcance)
2. [Flujo General de Acceso](#2-flujo-general-de-acceso)
3. [Habilitación de Cuentas (Personal del CESFAM)](#3-habilitación-de-cuentas-personal-del-cesfam)
   - [3.1 Desde Secretaría / SOME (Ficha Demográfica)](#31-desde-secretaría--some-ficha-demográfica)
   - [3.2 Desde Administración (Mantenedor de Usuarios)](#32-desde-administración-mantenedor-de-usuarios)
   - [3.3 Deshabilitar, Rehabilitar o Eliminar el Acceso](#33-deshabilitar-rehabilitar-o-eliminar-el-acceso)
4. [Primer Ingreso e Inicio de Sesión (Paciente)](#4-primer-ingreso-e-inicio-de-sesión-paciente)
5. [Uso del Portal del Paciente](#5-uso-del-portal-del-paciente)
   - [5.1 Pantalla de Inicio](#51-pantalla-de-inicio)
   - [5.2 Mis Citas y Anulación de Horas](#52-mis-citas-y-anulación-de-horas)
   - [5.3 Consultas e Indicaciones](#53-consultas-e-indicaciones)
   - [5.4 Recetas, Órdenes de Exámenes y Derivaciones (Imprimir / PDF)](#54-recetas-órdenes-de-exámenes-y-derivaciones-imprimir--pdf)
   - [5.5 Mis Datos Personales](#55-mis-datos-personales)
6. [Privacidad y Seguridad de la Información](#6-privacidad-y-seguridad-de-la-información)
7. [Preguntas Frecuentes y Solución de Problemas](#7-preguntas-frecuentes-y-solución-de-problemas)

---

## 1. Introducción y Alcance

El **Portal de Pacientes** permite que las personas inscritas en el CESFAM accedan de manera segura —utilizando la misma pantalla de inicio de sesión institucional— a su información de salud y agenda personal, desde un computador o teléfono móvil.

A través de este módulo, el paciente puede:

- Consultar sus **próximas citas agendadas** (fecha, hora, profesional, especialidad y box) y su **historial de citas anteriores**.
- **Anular una cita futura** si no podrá asistir, liberando automáticamente el bloque horario para otra persona.
- Revisar su **historial de consultas clínicas**, incluyendo diagnóstico principal e **indicaciones de tratamiento y seguimiento**.
- Consultar e **imprimir / guardar en PDF** sus **recetas médicas**, **órdenes de exámenes** y **derivaciones (interconsultas)** con el formato oficial del CESFAM.
- Mantener actualizados sus **datos personales de contacto y domicilio** (teléfono, dirección, comuna y estado civil).

---

## 2. Flujo General de Acceso

```mermaid
flowchart LR
    A["Secretaría o Admin\nhabilita acceso del paciente"] --> B["AWS Cognito envía\ncontraseña temporal al correo"]
    B --> C["Paciente ingresa en /login\ncon correo y clave temporal"]
    C --> D["Define su contraseña\ndefinitiva"]
    D --> E["Acceso al Portal Paciente\n(Citas, Consultas, Documentos y Perfil)"]
```

---

## 3. Habilitación de Cuentas (Personal del CESFAM)

Por seguridad, los pacientes no se auto-registran de forma libre: su cuenta debe ser habilitada por personal autorizado (**Secretaría / SOME** o **Administrador**) a partir de una ficha de paciente ya inscrita en el CESFAM.

### 3.1 Desde Secretaría / SOME (Ficha Demográfica)

1. Inicie sesión con su cuenta de **Secretaría / SOME**.
2. Desde el inicio, ingrese a **Buscar Pacientes** y busque a la persona por **RUT**, **Nombre** o **Apellido**.
3. Abra la **Ficha Demográfica** del paciente.
4. Desplácese hasta la tarjeta **Acceso al Portal de Pacientes** (ubicada al final de la ficha).
5. Verifique o ingrese el **Correo electrónico del paciente** (el campo se precarga automáticamente si la ficha ya tenía un correo registrado).
6. Presione el botón **Habilitar acceso al portal**.
7. El sistema realizará automáticamente las siguientes acciones:
   - Crea la cuenta en **AWS Cognito** con rol **Paciente**.
   - Vincula la cuenta a la ficha clínica del paciente y actualiza su correo de contacto.
   - Envía un correo electrónico al paciente con su **contraseña temporal** (válida por 7 días).
8. La etiqueta de la tarjeta cambiará a **Portal Habilitado** y mostrará el correo de acceso vinculado.

> **Nota:** El personal clínico (**Matrona**) puede ver en la Ficha Demográfica si el paciente tiene o no portal habilitado, pero sólo Secretaría/SOME y Administración pueden crear o modificar el acceso.

---

### 3.2 Desde Administración (Mantenedor de Usuarios)

1. Inicie sesión con su cuenta de **Administrador** (accederá al portal `/admin`).
2. En el menú lateral, seleccione **Usuarios**.
3. Presione el botón **Habilitar acceso a paciente** (ubicado sobre la barra de búsqueda).
4. En la ventana emergente:
   - Use el buscador para localizar al paciente sin cuenta por **RUT** o **nombre** y presione **Buscar**.
   - Seleccione al paciente en la lista desplegable **Paciente**.
   - Confirme o ingrese el **Correo electrónico de ingreso**.
   - Presione **Habilitar acceso**.
5. La nueva cuenta aparecerá en el listado de usuarios con rol **Paciente** y su RUT identificado en la columna **Ficha vinculada**.

> **Importante:** El botón *Agregar usuario* está reservado para personal interno (Matrona, Secretaría, Administrador). Las cuentas de pacientes siempre deben crearse mediante **Habilitar acceso a paciente** o desde la **Ficha Demográfica**, para asegurar la vinculación 1:1 con su ficha clínica.

---

### 3.3 Deshabilitar, Rehabilitar o Eliminar el Acceso

- **Deshabilitar / Rehabilitar desde Secretaría:** en la Ficha Demográfica del paciente, dentro de la tarjeta *Acceso al Portal de Pacientes*, presione **Deshabilitar acceso** (impide iniciar sesión conservando toda su información) o **Rehabilitar acceso** cuando corresponda.
- **Desde Administración (Usuarios):** puede usar las acciones **Deshabilitar**, **Habilitar** o **Eliminar** en la fila del usuario.
  - Si elimina definitivamente la cuenta de un paciente, sólo se borra el acceso en el sistema y en AWS Cognito; **su ficha clínica, historial de citas y atenciones se conservan intactos**.

---

## 4. Primer Ingreso e Inicio de Sesión (Paciente)

1. Ingrese a la dirección web del portal del CESFAM (pantalla de **Iniciar sesión**).
2. En **Correo electrónico o usuario**, escriba el correo con el que le habilitaron la cuenta.
3. En **Contraseña**, ingrese la **contraseña temporal** recibida por correo electrónico.
4. Presione **Ingresar al portal**.
5. **Sólo en el primer ingreso**, el sistema mostrará la pantalla **Defina su nueva contraseña**:
   - Escriba su nueva contraseña definitiva y confírmela en el segundo campo.
   - **Requisitos de seguridad:** mínimo **8 caracteres**, incluyendo letras **mayúsculas**, **minúsculas** y **números**.
   - Presione **Establecer contraseña e ingresar**.
6. Será redirigido automáticamente a la pantalla principal de su **Portal Paciente**.

> En ingresos posteriores sólo deberá escribir su correo electrónico y su contraseña definitiva.

### Cerrar sesión
Para salir de forma segura (especialmente si usa un equipo compartido), presione el botón **Cerrar Sesión** ubicado en la esquina superior derecha del encabezado y confirme la acción.

---

## 5. Uso del Portal del Paciente

### 5.1 Pantalla de Inicio

Al iniciar sesión verá la barra superior del CESFAM (con su nombre, rol *Paciente*, reloj en tiempo real y botón *Cerrar Sesión*) y su panel de bienvenida:

- **Banner de bienvenida:** muestra su saludo personalizado y el contador de **Próximas Citas**.
- **Tarjeta destacada "Tu próxima cita":** aparece automáticamente cuando tiene al menos una cita futura activa, indicando fecha, hora, profesional, box y un acceso directo a **Gestionar mis citas**.
- **Cuatro módulos de acceso rápido:**
  1. **Mis Citas** — Próximas horas, historial de citas y anulación.
  2. **Consultas e Indicaciones** — Historial de atenciones, diagnósticos e indicaciones.
  3. **Recetas, Órdenes y Derivaciones** — Documentos clínicos listos para imprimir o guardar en PDF.
  4. **Mis Datos Personales** — Ficha de afiliación y actualización de datos de contacto.

Al ingresar a cualquiera de estos módulos verá una barra de pestañas superior que le permite cambiar rápidamente entre secciones, además del botón **Volver al Inicio**.

---

### 5.2 Mis Citas y Anulación de Horas

Esta pestaña se divide en dos secciones:

#### A) Próximas Citas Agendadas
Muestra tarjetas con cada cita futura activa indicando:
- Fecha y hora de citación.
- Estado actual de la cita.
- Profesional asignado y su especialidad.
- Box de atención (o *"Box por confirmar en recepción"* si aún no ha sido asignado).

**¿Cómo anular una cita futura?**
1. Ubique la cita que desea cancelar y presione el botón **Anular cita**.
2. En la ventana de confirmación, revise la fecha, hora y profesional mostrados.
3. Presione **Sí, anular cita** (o **Mantener cita** si cambió de opinión).
4. La cita pasará inmediatamente al estado **Anulada**, se moverá a la sección *Citas Anteriores* y el bloque horario quedará libre para otra persona.

> **Reglas para la anulación:**
> - Sólo se pueden anular citas en estado **Agendada** cuya fecha y hora aún no hayan pasado.
> - Si usted ya fue recepcionado en SOME (**Recepcionada**), está **En consulta**, ya fue **Atendida** o la hora ya transcurrió, el botón *Anular cita* no estará disponible.

#### B) Citas Anteriores
Tabla cronológica con todas sus citas atendidas, anuladas o pasadas. Si la cita tiene una atención clínica registrada, aparecerá el botón **Ver consulta** para ir directamente al detalle en la pestaña de consultas.

| Estado de la cita | Significado |
| :--- | :--- |
| **Agendada** | Hora reservada y confirmada en agenda (se puede anular antes de su horario). |
| **Recepcionada** | Llegada confirmada en SOME; en sala de espera. |
| **En consulta** | Atención clínica en curso con el profesional. |
| **Atendida** | Consulta finalizada y registrada. |
| **No asiste** | Inasistencia registrada al bloque horario. |
| **Anulada** | Cita cancelada (bloque horario liberado). |

---

### 5.3 Consultas e Indicaciones

Presenta la cronología de sus atenciones clínicas finalizadas en formato de acordeón (la consulta más reciente se abre automáticamente):

- Use **Expandir todo** o **Colapsar todo** para abrir o cerrar todas las consultas a la vez, o haga clic en la cabecera de cualquier consulta individual.
- En cada atención podrá revisar:
  - **Motivo de consulta**, fecha, hora, profesional tratante y box.
  - **Diagnóstico Principal** destacado en la cabecera.
  - **Indicaciones de Tratamiento y Seguimiento** (cuidados generales, controles y recomendaciones, mostradas de forma separada de los medicamentos).
  - Resumen de **Receta Médica**, **Órdenes de Examen** y **Derivaciones** emitidas en esa consulta.
- Si la consulta generó documentos imprimibles, verá el botón **Imprimir (N)** en la cabecera para imprimir o guardar en PDF todos los documentos de esa atención de una sola vez.

---

### 5.4 Recetas, Órdenes de Exámenes y Derivaciones (Imprimir / PDF)

Centraliza todos los documentos emitidos en sus distintas consultas para que pueda encontrarlos fácilmente:

1. **Filtros por tipo:** utilice los botones superiores **Todos**, **Recetas**, **Órdenes de Examen** o **Derivaciones** para filtrar la lista.
2. **Información visible por documento:**
   - **Receta Médica:** lista de medicamentos recetados con presentación, dosis, frecuencia, duración, instrucciones específicas e indicaciones clínicas asociadas.
   - **Orden de Exámenes:** listado de exámenes de laboratorio o imagenología solicitados y sus observaciones/preparación (por ejemplo, ayuno).
   - **Derivación / Interconsulta:** destino interno o externo, prioridad (**Normal** o **URGENTE**) y motivo de la derivación.
3. **Imprimir o Guardar como PDF:**
   - Presione el botón **Imprimir / PDF** en el documento deseado.
   - Se abrirá la ventana de impresión de su navegador con el formato oficial del CESFAM (membrete con dirección/teléfono del centro, datos del paciente, detalle del documento y pie de firma del profesional).
   - Seleccione su impresora o elija **"Guardar como PDF"** para conservar una copia digital en su computador o celular.

---

### 5.5 Mis Datos Personales

Permite consultar su ficha de inscripción y actualizar sus datos de contacto:

#### Datos que puede actualizar directamente
En el formulario **Actualizar Datos de Contacto**:
1. Modifique cualquiera de los siguientes campos:
   - **Teléfono de Contacto** (formato chileno de 8 o 9 dígitos, por ejemplo `+56 9 1234 5678`).
   - **Dirección Domiciliaria**.
   - **Comuna**.
   - **Estado Civil**.
2. Presione **Guardar cambios**.
3. Recibirá una notificación de confirmación y el indicador cambiará a **Datos sincronizados**.

#### Datos de sólo lectura
En la tarjeta **Identificación y Afiliación CESFAM** se muestran su **Correo de Acceso**, **RUT**, **Sector CESFAM**, **Previsión**, **Región** y **Fecha de ingreso al programa**. Por normativa y resguardo de identidad, cualquier modificación en estos datos debe solicitarse presencialmente en **SOME**.

---

## 6. Privacidad y Seguridad de la Información

- **Aislamiento estricto por paciente:** el servidor identifica automáticamente su ficha a partir de su sesión autenticada en AWS Cognito. Ningún paciente puede consultar, modificar ni anular información perteneciente a otra persona.
- **Confidencialidad clínica:** en cumplimiento de buenas prácticas clínicas, las notas internas de evolución y anamnesis registradas por el equipo profesional no se muestran en el portal; sólo se exhiben diagnóstico, indicaciones, recetas, órdenes y derivaciones destinadas al paciente.
- **Protección de credenciales:** las contraseñas se gestionan exclusivamente en AWS Cognito y nunca se almacenan en la base de datos del CESFAM.

---

## 7. Preguntas Frecuentes y Solución de Problemas

| Situación | Causa probable y solución |
| :--- | :--- |
| **No recibí el correo con mi contraseña temporal.** | Revise la carpeta de *Spam* o *Correo no deseado*. Si no aparece, confirme en Secretaría / SOME que el correo registrado en su ficha no tenga errores de escritura. |
| **Mi contraseña temporal venció (más de 7 días).** | Acérquese o comuníquese con Secretaría / SOME o Administración del CESFAM para gestionar el restablecimiento de su acceso. |
| **Al iniciar sesión dice "Su cuenta no está habilitada en el sistema del CESFAM".** | Su cuenta aún no ha sido activada o fue deshabilitada temporalmente. Consulte en Secretaría / SOME para verificar el estado de su acceso. |
| **No veo el botón "Anular cita" en una de mis citas.** | Sólo se pueden anular citas futuras en estado **Agendada**. Si la cita ya fue recepcionada, atendida o su horario ya pasó, no es posible anularla desde el portal. |
| **No puedo cambiar mi RUT, nombre, previsión o correo desde "Mis Datos Personales".** | Esos campos son datos oficiales de identificación o identidad de acceso; deben actualizarse presencialmente en Secretaría / SOME. |
| **El formulario de perfil rechaza mi número de teléfono.** | Verifique que tenga 8 o 9 dígitos válidos (por ejemplo `912345678` o `+56 9 1234 5678`) sin letras. |
| **No aparecen consultas o recetas todavía.** | Las consultas y documentos aparecen automáticamente una vez que la matrona o profesional finaliza y registra la atención en el sistema. |
