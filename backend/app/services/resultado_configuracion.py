
# Construye los objetos que devuelve el cálculo de una configuración

def configurar_objeto_banda(banda, cantidad_bandas, ancho, largo, tipo_empalme, subtipo_empalme, precios):
    return {
        "articulo": banda,
        "cantidad": cantidad_bandas,
        "ancho": ancho,
        "largo": largo,
        "precio": round(precios["banda"], 2),
        "tipo_empalme": tipo_empalme,
        "subtipo_empalme": subtipo_empalme,
        "precio_empalme": round(precios["empalme"], 2),
    }


def _configurar_lado_longitudinal(perfil, precio_final):
    if perfil is None or perfil.codigo is None:
        return None

    return {
        "codigo": perfil.codigo,
        "cantidad": perfil.cantidad,
        "distancia_margen": perfil.distanciaBordeCentro,
        "precio_final": round(precio_final, 2),
    }


def configurar_objeto_perfil_longitudinal(perfil, superior, inferior, precios):
    if perfil is None:
        return None

    return {
        "precio_material": round(precios["material"], 2),
        "precio_soldadura": round(precios["soldadura"], 2),
        "precio_final": round(precios["final"], 2),
        "superior": _configurar_lado_longitudinal(superior, precios["superior"]),
        "inferior": _configurar_lado_longitudinal(inferior, precios["inferior"]),
    }


def _configurar_hilera(calculo, margen_izquierdo, margen_derecho, color):
    if calculo is None:
        return None

    return {
        "codigo": calculo["codigo_perfil"],
        "cantidad": calculo["numero_perfiles"],
        "paso": calculo["distancia_paso"],
        "ancho": calculo["ancho_perfil"],
        "margen_izquierdo": margen_izquierdo,
        "margen_derecho": margen_derecho,
        "color": color,
        "precio_final": round(calculo["precio_final"], 2),
    }


def configurar_objeto_perfil_transversal(perfil, calculo, precios, hilera1, hilera2):
    if perfil is None:
        return None

    return {
        "codigo": perfil.codigoPerfil,
        "cantidad": calculo.get("numero_pefiles"),
        "margen": perfil.margen,
        "ancho": calculo.get("ancho_perfil"),
        "perfiles_por_fila": perfil.hileras,
        "ancho1": perfil.ancho1,
        "ancho2": perfil.ancho2,
        "luz": perfil.luz,
        "paso": calculo.get("distancia_paso"),
        "precio_material": round(precios["material"], 2),
        "precio_soldadura": round(precios["soldadura"], 2),
        "precio_final": round(precios["final"], 2),
        "tresbolillo": perfil.tresbolillo,
        "hileras": perfil.hilerasT,
        "precio_tresbolillo_final": round(precios["tresbolillo"], 2),
        "hilera1": _configurar_hilera(hilera1, perfil.margenIzqH1, perfil.margenDerH1, perfil.colorH1),
        "hilera2": _configurar_hilera(hilera2, perfil.margenIzqH2, perfil.margenDerH2, perfil.colorH2),
    }


def configurar_objeto_runer(runer, precios):
    if runer is None:
        return None

    return {
        "codigo": runer.codigoRuner,
        "cantidad": runer.cantidad,
        "margen": runer.margen,
        "luz": runer.luz,
        "ancho": runer.anchoRuner,
        "precio_material": round(precios["precio_runer_total"], 2),
        "precio_soldadura": round(precios["precio_soldadura_total"], 2),
        "precio_final": round(precios["precio_final"], 2),
    }


def configurar_objeto_perforacion(perforacion, calculo):
    if perforacion is None:
        return None

    return {
        "agujeros_por_fila": perforacion.agujerosPorFila,
        "filas": perforacion.filas,
        "diametro": perforacion.diametro,
        "precio_final": round(calculo["precio_total"], 2),
        "paso": calculo["paso_filas"],
    }


def configurar_objeto_onda(onda, calculo):
    if onda is None:
        return None

    return {
        "codigoOnda": onda.codigoOnda,
        "cantidad": onda.cantidad,
        "columnas": onda.columnas,
        "continua": onda.continua,
        "base": onda.base,
        "altura": onda.altura,
        "anchoOndaTotal": onda.anchoOndaTotal,
        "anchoOnda": onda.anchoOnda,
        "pisada": onda.pisada,
        "margen": onda.margen,
        "luz": onda.luz,
        "paso": onda.paso,
        "comentarios": onda.comentarios,
        "tipo": calculo["tipo_onda"],
        "precio_unitario": round(calculo["precio_onda"], 2),
        "precio_material": round(calculo["precio_onda_total"], 2),
        "precio_final": round(calculo["precio_final"], 2),
    }
