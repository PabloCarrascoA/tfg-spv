from pydantic import BaseModel, Field
from typing import Literal, Optional


class FormaPagoRequest(BaseModel):
    cod: str
    id: str
    value: str
class ClienteRequest(BaseModel):
    id: str
    cod: str
    nombre: str
    id_forma_pago: Optional[FormaPagoRequest] = None

class ConjuntosAcabados(BaseModel):
    cod: str
    id: str
    value: str
class BandaRequest(BaseModel):
    id: str
    cod: str
    pvp1: float
    codigo_barras: str
    color: Optional[str] = None
    descripcion: Optional[str] = None
    id_conjunto_acabados: Optional[ConjuntosAcabados] = None


class PerfilTRequest(BaseModel):

        # modo normal

        codigoPerfil: Optional[str] = None
        cantidad: Optional[float] = None
        distancia: Optional[float] = None
        ancho: Optional[float] = None
        margen: Optional[float] = None
        hileras: Optional[float] = None
        identico: Optional[bool] = None
        centrado: Optional[bool] = None
        ancho1: Optional[float] = None
        ancho2: Optional[float] = None
        luz: Optional[float] = None
        color: Optional[str] = None
        tipoPerfilT: Optional[str] = None

        # modo tresbolillo

        tresbolillo: Optional[bool] = None
        hilerasT: Optional[float] = None

        codigoPerfilTH1: Optional[str] = None
        tipoPerfilTH1: Optional[str] = None
        colorH1: Optional[str] = None
        nPerfilesH1: Optional[float] = None
        pasoH1: Optional[float] = None
        anchoPerfH1: Optional[float] = None
        margenIzqH1: Optional[float] = None
        margenDerH1: Optional[float] = None

        codigoPerfilTH2: Optional[str] = None
        tipoPerfilTH2: Optional[str] = None
        colorH2: Optional[str] = None
        nPerfilesH2: Optional[float] = None
        pasoH2: Optional[float] = None
        anchoPerfH2: Optional[float] = None
        margenIzqH2: Optional[float] = None
        margenDerH2: Optional[float] = None

class OndaRequest(BaseModel):
    codigoOnda: str
    cantidad: int = Field(default=1, gt=0)
    columnas: int = Field(default=1, gt=0)
    continua: Optional[bool] = None
    base: Optional[float] = None
    altura: Optional[float] = None
    anchoOndaTotal: Optional[float] = None
    anchoOnda: Optional[float] = None
    pisada: Optional[float] = None
    margen: Optional[float] = None
    luz: Optional[float] = None
    paso: Optional[float] = None
    comentarios: Optional[str] = None


class OndaResponse(OndaRequest):
    tipo: Optional[str] = None


class RunerRequest(BaseModel):
    codigoRuner: str
    cantidad: int = Field(default=1, gt=0, le=3)
    margen: Optional[float] = None
    luz: Optional[float] = None
    anchoRuner: Optional[float] = None
    comentarios: Optional[str] = None
    color: Optional[str] = None
    tipo: Optional[str] = None


class PerfilLongitudinalLadoRequest(BaseModel):
    activo: bool = False
    codigo: Optional[str] = None
    cantidad: Optional[int] = Field(default=None, gt=0)
    distanciaBordeCentro: Optional[float] = None
    distanciaBordeBanda: Optional[float] = None
    distanciaEntreBandas: Optional[float] = None
    distancia: Optional[float] = None
    acotado: Optional[int] = None
    centrado: Optional[bool] = None
    extremos: Optional[bool] = None
    tipo: Optional[str] = None
    color: Optional[str] = None


class PerfilLRequest(BaseModel):
    superior: Optional[PerfilLongitudinalLadoRequest] = None
    inferior: Optional[PerfilLongitudinalLadoRequest] = None
    comentarios: Optional[str] = None


class PerforacionRequest(BaseModel):
    agujerosPorFila: float = Field(gt=0)
    filas: float = Field(gt=0)
    diametro: float = Field(default=10, gt=0)


class CalculoBandaRequest(BaseModel):

    cliente: Optional[ClienteRequest] = None
    
    # Campos para banda

    banda: Optional[BandaRequest] = None
    
    cantidad_bandas: Optional[int] = Field(default=1, gt=0)
    largo_banda: Optional[float] = Field(default=None, gt=0)
    ancho_banda: Optional[float] = Field(default=None, gt=0)

    # Campos para empalme

    tipo_empalme: Optional[Literal[
        "banda-abierta",
        "banda-sin-fin",
        "extremos-preparados",
        "emp-mec-galvan",
        "emp-mec-inox",
        "emp-mec-plastico",
        "grapas"
    ]] = None

    subtipo_empalme: Optional[str] = None

    codigo_empalme: Optional[str] = None

    # Campos para perfil

    # Perfil transversal

    perfilT: Optional[PerfilTRequest] = None

    #perfil longitudinal

    perfilL: Optional[PerfilLRequest] = None

    # Campos para runer

    runer: Optional[RunerRequest] = None

    # Campos para perforaciones

    perforacion: Optional[PerforacionRequest] = None

    #Campos para la onda

    onda: Optional[OndaRequest] = None


class CalculoBandaResponse(BaseModel):

    cliente: Optional[ClienteRequest] = None

    cantidad_bandas: Optional[int] = None
    ancho_banda: Optional[float] = None
    largo_banda: Optional[float] = None
    banda: Optional[BandaRequest] = None
    tipo_empalme: Optional[str] = None
    subtipo_empalme: Optional[str] = None
    precio_banda: float
    precio_empalme: float

    codigo_perfil_superior: Optional[str] = None
    codigo_perfil_inferior: Optional[str] = None
    precio_perfil_superior: Optional[float] = None
    precio_perfil_inferior: Optional[float] = None
    n_perfiles_superior: Optional[float] = None
    n_perfiles_inferior: Optional[float] = None
    distancia_margen_superior: Optional[float] = None
    distancia_margen_inferior: Optional[float] = None
    precio_perfilL: Optional[float] = None
    precio_soldaduraL: Optional[float] = None
    precio_perfilL_S: Optional[float] = None
    precio_perfilL_I: Optional[float] = None
    precio_perfilL_final: Optional[float] = None

    codigo_perfilT: Optional[str] = None
    n_perfilesT: Optional[float] = None
    margen_lateral: Optional[float] = None
    ancho_perfilT: Optional[float] = None
    n_hileras: Optional[float] = None
    ancho1: Optional[float] = None
    ancho2: Optional[float] = None
    luz_interior: Optional[float] = None
    distancia_paso: Optional[float] = None
    precio_perfilT: Optional[float] = None
    precio_soldaduraT: Optional[float] = None
    precio_perfilT_final: Optional[float] = None

    tresbolillo: Optional[bool] = None  
    hilerasT: Optional[float] = None    

    codigo_perfilTH1: Optional[str] = None
    n_perfilesH1: Optional[float] = None
    paso_H1: Optional[float] = None
    ancho_perfilH1: Optional[float] = None
    margen_izq_H1: Optional[float] = None
    margen_der_H1: Optional[float] = None
    color_H1: Optional[str] = None
    precio_perfilTH1_final: Optional[float] = None

    codigo_perfilTH2: Optional[str] = None
    n_perfilesH2: Optional[float] = None
    paso_H2: Optional[float] = None
    ancho_perfilH2: Optional[float] = None
    margen_izq_H2: Optional[float] = None
    margen_der_H2: Optional[float] = None
    color_H2: Optional[str] = None
    precio_perfilTH2_final: Optional[float] = None

    precio_perfilT_tresbolillo_final: Optional[float] = None

    codigo_runer: Optional[str] = None
    n_perfiles_runer: Optional[float] = None
    margen_runer: Optional[float] = None
    luz_runer: Optional[float] = None
    ancho_runer: Optional[float] = None
    precio_runer: Optional[float] = None
    precio_runer_soldadura: Optional[float] = None
    precio_runer_final: Optional[float] = None

    agujeros_x_fila: Optional[float] = None
    filas_x_agujero: Optional[float] = None
    diametro_perforacion: Optional[float] = None
    precio_perforaciones: Optional[float] = None
    paso_filas: Optional[float] = None

    onda: Optional[OndaResponse] = None
    codigo_onda: Optional[str] = None
    n_ondas: Optional[int] = None
    base_onda: Optional[float] = None
    altura_onda: Optional[float] = None
    ancho_onda: Optional[float] = None
    continuidad_onda: Optional[bool] = None
    pisada_onda: Optional[float] = None
    precio_onda: Optional[float] = None
    precio_onda_total: Optional[float] = None
    precio_ondas_final: Optional[float] = None
    precio_total: float
