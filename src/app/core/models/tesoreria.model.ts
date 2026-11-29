export type EstadoObligacion = 'PENDIENTE' | 'PAGADO_TOTAL' | 'PAGADO_PARCIAL' | 'VENCIDO' | 'CANCELADO_POR_TRASLADO';
export type TipoConcepto = 'MATRICULA' | 'PENSION' | 'CERTIFICADO' | 'OTRO';
export type MetodoPago = 'EFECTIVO' | 'TRANSFERENCIA' | 'TARJETA_CREDITO' | 'TARJETA_DEBITO' | 'YAPE' | 'PLIN' | 'PAGO_EFECTIVO';
export type EstadoPago = 'APROBADO' | 'RECHAZADO' | 'REVERTIDO';
export type PasarelaProveedor = 'CULQI' | 'NIUBIZ' | 'MERCADO_PAGO' | 'CAJA_EFECTIVO' | 'TRANSFERENCIA';
export type TipoComprobante = 'BOLETA' | 'RECIBO_INTERNO';
export type EstadoComprobante = 'EMITIDO' | 'ANULADO';
export interface ConceptoCobroResponseDto { id: number; codigo: string; nombre: string; tipoConcepto: TipoConcepto; montoSugerido: number; activo?: boolean; diaVencimiento?: number; }
export type AlcanceCobroMasivo = 'TODOS' | 'NIVEL' | 'GRADO' | 'SECCION' | 'SELECCION';
export type TipoCobroMasivo = 'MATRICULA' | 'EXTRAORDINARIO';

export interface MatriculaParaCobro {
  id: number;
  estudiante: string;
  anio: number;
  anioLectivoId?: number | null;
  nivelId?: number | null;
  nivelNombre?: string | null;
  gradoId?: number | null;
  gradoNombre?: string | null;
  seccionId?: number | null;
  seccionLetra?: string | null;
  dni?: string | null;
}

export interface GenerarObligacionesMasivasRequestDto {
  tipo: TipoCobroMasivo;
  conceptoId?: number | null;
  alcance: AlcanceCobroMasivo;
  anioLectivoId: number;
  nivelId?: number | null;
  gradoId?: number | null;
  seccionId?: number | null;
  matriculaIds?: number[];
  vencimiento: string;
}

export interface GenerarObligacionesMasivasResponseDto {
  generadas: number;
  omitidas: number;
  totalEvaluadas: number;
}
export interface ConceptoExtraordinario {
  nombre: string;
  tipo: 'OTRO' | 'CERTIFICADO';
  monto: number | null;
  activo: boolean;
  vencimiento?: string | null;
}
export interface GenerarObligacionesAnualesRequestDto { matriculaId: number; conceptoMatriculaId: number; conceptoPensionId: number; primerVencimiento: string; }
export interface CrearObligacionMatriculaRequestDto { matriculaId: number; fechaVencimiento: string; }

export interface ObligacionResponseDto {
  id: number;
  matriculaId: number;
  conceptoId?: number;
  tipoConcepto: TipoConcepto;
  numeroCuota?: number;
  descripcion: string;
  fechaVencimiento: string;
  montoBase: number;
  montoMora: number;
  montoDescuento: number;
  totalPagado: number;
  saldoPendiente: number;
  estado: EstadoObligacion;
  nombreEstudiante: string;
}

export interface TransaccionResponseDto {
  id: number;
  obligacionPagoId: number;
  pasarelaProveedor: PasarelaProveedor;
  pasarelaTransaccionId?: string;
  metodoPago: MetodoPago;
  montoPagado: number;
  fechaPago: string;
  estadoPago: EstadoPago;
  payloadWebhook?: Record<string, unknown>;
}

export interface PreferenciaMercadoPagoResponseDto {
  preferenceId: string;
  initPoint: string;
  sandboxInitPoint: string;
  publicKey: string;
}

export interface ComprobanteResponseDto {
  id: number;
  pagoTransaccionId: number;
  tipoComprobante: TipoComprobante;
  serie: string;
  correlativo: number;
  fechaEmision: string;
  montoTotal: number;
  estadoComprobante: EstadoComprobante;
  fechaAnulacion?: string;
  motivoAnulacion?: string;
  urlPdfComprobante?: string;
}

export interface RegistrarPagoCajaRequestDto {
  obligacionPagoId: number;
  pasarelaTransaccionId: string;
  metodoPago: MetodoPago;
  montoPagado: number;
}

export interface CrearPreferenciaMercadoPagoDto {
  obligacionPagoId: number;
  backUrlSuccess?: string;
  backUrlFailure?: string;
}

export interface CrearPreferenciaAdelantoMercadoPagoDto {
  obligacionPagoIds: number[];
  backUrlSuccess?: string;
  backUrlFailure?: string;
}
