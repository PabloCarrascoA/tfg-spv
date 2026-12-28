import logging

from app.services.isbue_service import CreacionIsbueSinConfirmar, SesionIsbueCaducada
from app.services import carrito_service, registro_service

logger = logging.getLogger(__name__)


def guardar_pedido(db, sesion, state_frontend):
    try:
        db.execute("BEGIN")
        lineas_carrito = carrito_service.listar_lineas(db, sesion.usuario_id)
        cliente = carrito_service.obtener_cliente(db, sesion.usuario_id) or {}
        db.commit()
        if not lineas_carrito:
            return {"estado": "fallido", "mensaje": "El carrito está vacío."}
        envio_id = registro_service.iniciar_envio(
            db, sesion, cliente, lineas_carrito, state_frontend.get("esPresupuesto")
        )
    except Exception:
        db.rollback()
        logger.exception("No se pudo registrar el envío")
        return {"estado": "fallido", "mensaje": "No se pudo guardar el registro local. El envío no se inició."}

    respuesta = _enviar_pedido(db, sesion, lineas_carrito, cliente, state_frontend)
    try:
        registro_service.finalizar_envio(db, envio_id, respuesta)
    except Exception:
        logger.exception("No se pudo actualizar el registro %s", envio_id)
        respuesta["mensaje"] += " El registro local quedó sin confirmar."
    if respuesta.pop("sesion_caducada", False):
        raise SesionIsbueCaducada(respuesta["mensaje"] + " Revisa el registro antes de volver a enviar.")
    return respuesta


def _enviar_pedido(db, sesion, lineas_carrito, cliente, state_frontend):
    isbue_service = sesion.isbue
    if not cliente:
        return {"estado": "fallido", "mensaje": "Falta el cliente del carrito. No se pudo enviar el documento a Isbue."}
    id_documento = None
    try:
        lineas_isbue, extras = isbue_service.obtener_lineas_y_extras_carrito(lineas_carrito)
        body = isbue_service.construir_body_isbue(lineas_isbue, state_frontend, cliente)
        respuesta = isbue_service.crear_pedido(body)
        id_documento = respuesta["data"]["id"]

        codigo_documento = respuesta["data"].get("cod")
        if codigo_documento in (None, ""):
            try:
                codigo_documento = isbue_service.obtener_codigo_documento(body["table"], id_documento)
            except SesionIsbueCaducada:
                raise
            except Exception:
                logger.exception("No se pudo consultar el código comercial del documento %s", id_documento)

        tipo_documento = "presupuesto" if state_frontend.get("esPresupuesto") else "pedido"
        mensaje_parcial = (
            f"Isbue creó el {tipo_documento}, pero no se pudieron consultar sus líneas. "
            "No se llegó a actualizar el ancho, el largo ni el acabado."
        )
        lineas_creadas = isbue_service.obtener_lineas_pedido(id_documento, state_frontend)
        if len(lineas_creadas) != len(extras):
            return {
                "estado": "parcial",
                "id_documento": id_documento,
                "codigo_documento": codigo_documento,
                "mensaje": "Isbue creó el documento, pero devolvió un número de líneas distinto al del carrito. No se actualizaron las medidas ni los acabados.",
            }

        for numero, (linea_creada, extra) in enumerate(zip(lineas_creadas, extras), start=1):
            mensaje_parcial = (
                f"Isbue creó el {tipo_documento}. No se pudo confirmar la actualización de las medidas "
                f"y el acabado de la línea {numero} de {len(extras)}. "
                f"Líneas con actualización confirmada: {numero - 1}."
            )
            actualizacion = isbue_service.actualizar_medidas_linea(
                linea_creada["id"], extra.get("ancho"), extra.get("largo"),
                state_frontend, extra.get("trabajo"), extra.get("acabado"),
            )
            if actualizacion is None:
                return {
                    "estado": "parcial",
                    "id_documento": id_documento,
                    "codigo_documento": codigo_documento,
                    "mensaje": f"La línea {numero} de {len(extras)} no tenía datos de medidas, trabajo o acabado para actualizar.",
                }
    except SesionIsbueCaducada:
        return {
            "sesion_caducada": True,
            "estado": "parcial" if id_documento is not None else "fallido",
            "codigo_documento": codigo_documento if id_documento is not None else None,
            "mensaje": ("Isbue creó el documento, pero la sesión caducó durante la actualización."
                        if id_documento is not None else "La sesión caducó al enviar el documento."),
        }
    except CreacionIsbueSinConfirmar:
        logger.exception("Isbue no confirmó la creación del documento")
        return {"estado": "sin_confirmar", "mensaje": "No se pudo confirmar si Isbue creó el documento."}
    except Exception:
        logger.exception("Error al enviar el pedido a Isbue")
        if id_documento is not None:
            return {
                "estado": "parcial",
                "id_documento": id_documento,
                "codigo_documento": codigo_documento,
                "mensaje": mensaje_parcial,
            }
        return {"estado": "fallido", "mensaje": "No se pudo enviar el documento a Isbue."}

    mensaje = "El envío a Isbue se ha completado."
    try:
        carrito_service.retirar_lineas_enviadas(db, sesion.usuario_id, [linea["id"] for linea in lineas_carrito])
    except Exception:
        logger.exception("El envío se completó, pero no se pudo actualizar el carrito")
        mensaje += " No se pudieron retirar las líneas enviadas del carrito."

    return {"estado": "completado", "id_documento": id_documento, "codigo_documento": codigo_documento, "mensaje": mensaje}
