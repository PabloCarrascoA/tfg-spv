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


class OndaResponse(BaseModel):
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
    tipo: Optional[str] = None
    precio_unitario: float
    precio_material: float
    precio_final: float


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


class PerfilLLadoCalculadoResponse(BaseModel):
    codigo: Optional[str] = None
    cantidad: Optional[float] = None
    distancia_margen: Optional[float] = None
    precio_final: Optional[float] = None


class HileraCalculadaResponse(BaseModel):
    codigo: Optional[str] = None
    cantidad: Optional[float] = None
    paso: Optional[float] = None
    ancho: Optional[float] = None
    margen_izquierdo: Optional[float] = None
    margen_derecho: Optional[float] = None
    color: Optional[str] = None
    precio_final: Optional[float] = None


class BandaCalculadaResponse(BaseModel):
    articulo: BandaRequest
    cantidad: Optional[int] = None
    ancho: Optional[float] = None
    largo: Optional[float] = None
    precio: float
    tipo_empalme: Optional[str] = None
    subtipo_empalme: Optional[str] = None
    precio_empalme: float


class PerfilLCalculadoResponse(BaseModel):
    precio_material: Optional[float] = None
    precio_soldadura: Optional[float] = None
    precio_final: Optional[float] = None
    superior: Optional[PerfilLLadoCalculadoResponse] = None
    inferior: Optional[PerfilLLadoCalculadoResponse] = None


class PerfilTCalculadoResponse(BaseModel):
    codigo: Optional[str] = None
    cantidad: Optional[float] = None
    margen: Optional[float] = None
    ancho: Optional[float] = None
    perfiles_por_fila: Optional[float] = None
    ancho1: Optional[float] = None
    ancho2: Optional[float] = None
    luz: Optional[float] = None
    paso: Optional[float] = None
    precio_material: Optional[float] = None
    precio_soldadura: Optional[float] = None
    precio_final: Optional[float] = None
    tresbolillo: Optional[bool] = None
    hileras: Optional[float] = None
    precio_tresbolillo_final: Optional[float] = None
    hilera1: Optional[HileraCalculadaResponse] = None
    hilera2: Optional[HileraCalculadaResponse] = None


class RunerCalculadoResponse(BaseModel):
    codigo: Optional[str] = None
    cantidad: Optional[float] = None
    margen: Optional[float] = None
    luz: Optional[float] = None
    ancho: Optional[float] = None
    precio_material: Optional[float] = None
    precio_soldadura: Optional[float] = None
    precio_final: Optional[float] = None


class PerforacionCalculadaResponse(BaseModel):
    agujeros_por_fila: Optional[float] = None
    filas: Optional[float] = None
    diametro: Optional[float] = None
    precio_final: Optional[float] = None
    paso: Optional[float] = None


class CalculoBandaResponse(BaseModel):
    cliente: Optional[ClienteRequest] = None
    banda: BandaCalculadaResponse
    perfilL: Optional[PerfilLCalculadoResponse] = None
    perfilT: Optional[PerfilTCalculadoResponse] = None
    runer: Optional[RunerCalculadoResponse] = None
    perforacion: Optional[PerforacionCalculadaResponse] = None
    onda: Optional[OndaResponse] = None
    precio_total: float
