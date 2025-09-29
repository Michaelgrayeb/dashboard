
export interface User {
  id: string;
  email: string;
  rol: 'cliente' | 'admin';
  empresa_ids: string[];
}

export interface Empresa {
  id: string;
  nombre: string;
  industria: string;
}

export interface FinancialData {
  id: string;
  fecha_valor: string;
  empresa_id: string;
  empresa?: string;
  industria?: string;
  categoria?: string | null;
  estado: 'pendiente' | 'validado' | 'archivado';

  // Financials
  ventas?: number;
  costos?: number; 
  gastos?: number;
  utilidad_neta: number;
  ingresos_netos?: number;
  utilidad_antes_de_impuestos?: number;
  
  // Balance Sheet
  activo_corriente?: number;
  total_de_activos?: number;
  pasivo_corriente?: number;
  total_de_pasivos?: number;
  inventario?: number;
  capital_contable?: number;
  cuentas_cobrar?: number;
  cuentas_pagar?: number;
  inversion?: number;

  // Meta
  fecha_registro?: string;
  usuario_registro?: string;
  ratios?: Ratios;
  metas?: Record<string, any>;
}


export interface Ratios {
  porcentaje_costo_ventas: number;
  porcentaje_gastos: number;
  porcentaje_utilidad_antes_impuestos: number;
  porcentaje_roa: number;
  razon_corriente: number;
  prueba_acida: number;
  porcentaje_deuda_a_capital: number;
  dias_de_inventario: number;
  dias_cuentas_por_cobrar: number;
}

export interface Meta {
  id: string;
  empresa_id: string;
  indicador: string;
  anio: number;
  mes: number;
  valor: number;
  fecha_registro?: string;
}

export interface DetailedAnalysisItem {
  indicador: string;
  valor_actual: string;
  variacion_porcentaje: string;
  observacion: string;
}

export interface AnalysisContent {
  titulo: string;
  resumen_ejecutivo: string;
  analisis_detallado: DetailedAnalysisItem[];
  recomendaciones: string[];
}

export interface Analysis {
  id: string;
  prompt: string;
  dato_ids: string[];
  analysis_content: AnalysisContent;
  usuario_registro: string;
  fecha_registro: string;
}

export interface ExcelUploadResponse {
  message: string;
  registros_creados: number;
  errores: string[];
}

export interface ApiError {
  detail: string;
}

// --- Shared Types for Sortable Tables ---
export type SortDirection = 'ascending' | 'descending';

export interface SortConfig {
  key: string;
  direction: SortDirection;
}

// --- BSC & KPI Types ---
export type Perspective = 'clientes' | 'operacion' | 'capital_humano';
export type KpiTrend = 'ascendente' | 'descendente';
export type KpiPeriodicity = 'Diaria' | 'Semanal' | 'Mensual' | 'Trimestral' | 'Anual';

export const ALL_PERIODICITIES: KpiPeriodicity[] = ['Diaria', 'Semanal', 'Mensual', 'Trimestral', 'Anual'];


export interface Kpi {
  id: string;
  empresa_id: string;
  nombre: string;
  descripcion?: string;
  unidad: string;
  perspectiva: Perspective;
  periodicidad: KpiPeriodicity;
  tendencia: KpiTrend;
  es_predeterminado: boolean;
  fecha_registro?: string;
}

export interface KpiValue {
  id: string;
  kpi_id: string;
  kpi?: Kpi;
  valor: number;
  fecha_valor: string;
  usuario_registro?: string;
  fecha_registro?: string;
}
