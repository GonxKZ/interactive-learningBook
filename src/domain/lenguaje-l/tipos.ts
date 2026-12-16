/**
 * Sistema de tipos estático de L y catálogo de funciones nativas.
 */

export type TipoPrimitivo = 'Ent' | 'Num' | 'Bool' | 'Texto' | 'Nada';

export interface CampoDeTipo {
  readonly nombre: string;
  readonly tipo: TipoDeL;
}

export interface TipoDeEstructura {
  readonly clase: 'estructura';
  readonly idEstructura: number;
  readonly nombre: string;
  readonly campos: readonly CampoDeTipo[];
}

export interface TipoDeFuncion {
  readonly clase: 'funcion';
  readonly parametros: readonly TipoDeL[];
  readonly retorno: TipoDeL;
}

export type TipoDeL =
  | { readonly clase: 'primitivo'; readonly nombre: TipoPrimitivo }
  | TipoDeEstructura
  | TipoDeFuncion
  | { readonly clase: 'error' };

export const TIPO_ENT: TipoDeL = { clase: 'primitivo', nombre: 'Ent' };
export const TIPO_NUM: TipoDeL = { clase: 'primitivo', nombre: 'Num' };
export const TIPO_BOOL: TipoDeL = { clase: 'primitivo', nombre: 'Bool' };
export const TIPO_TEXTO: TipoDeL = { clase: 'primitivo', nombre: 'Texto' };
export const TIPO_NADA: TipoDeL = { clase: 'primitivo', nombre: 'Nada' };
export const TIPO_ERROR: TipoDeL = { clase: 'error' };

export const ID_ESTRUCTURA_PARTICULA = 0;

/** Estructura del anfitrión compartida con la simulación de partículas «P». */
export const TIPO_PARTICULA: TipoDeEstructura = {
  clase: 'estructura',
  idEstructura: ID_ESTRUCTURA_PARTICULA,
  nombre: 'Particula',
  campos: [
    { nombre: 'id', tipo: TIPO_ENT },
    { nombre: 'x', tipo: TIPO_NUM },
    { nombre: 'y', tipo: TIPO_NUM },
    { nombre: 'vx', tipo: TIPO_NUM },
    { nombre: 'vy', tipo: TIPO_NUM },
    { nombre: 'edad', tipo: TIPO_ENT },
  ],
};

export const TIPOS_PRIMITIVOS: ReadonlyMap<string, TipoDeL> = new Map([
  ['Ent', TIPO_ENT],
  ['Num', TIPO_NUM],
  ['Bool', TIPO_BOOL],
  ['Texto', TIPO_TEXTO],
  ['Nada', TIPO_NADA],
]);

export const NATIVAS_SIMPLES = ['escribe', 'raiz', 'suelo', 'num', 'ent'] as const;
export type NombreNativaSimple = (typeof NATIVAS_SIMPLES)[number];

export const NATIVAS_SOBRECARGADAS = ['texto', 'abs', 'min', 'max'] as const;
export type NombreNativaSobrecargada = (typeof NATIVAS_SOBRECARGADAS)[number];

export type IdNativaResuelta =
  | 'escribe'
  | 'texto_e'
  | 'texto_n'
  | 'texto_b'
  | 'texto_t'
  | 'raiz'
  | 'suelo'
  | 'num'
  | 'ent'
  | 'abs_e'
  | 'abs_n'
  | 'min_e'
  | 'min_n'
  | 'max_e'
  | 'max_n';

export const TIPOS_DE_NATIVAS_SIMPLES: Readonly<Record<NombreNativaSimple, TipoDeFuncion>> = {
  escribe: { clase: 'funcion', parametros: [TIPO_TEXTO], retorno: TIPO_NADA },
  raiz: { clase: 'funcion', parametros: [TIPO_NUM], retorno: TIPO_NUM },
  suelo: { clase: 'funcion', parametros: [TIPO_NUM], retorno: TIPO_NUM },
  num: { clase: 'funcion', parametros: [TIPO_ENT], retorno: TIPO_NUM },
  ent: { clase: 'funcion', parametros: [TIPO_NUM], retorno: TIPO_ENT },
};

export function esTipoPrimitivo(tipo: TipoDeL, nombre: TipoPrimitivo): boolean {
  return tipo.clase === 'primitivo' && tipo.nombre === nombre;
}

export function tiposDeLIguales(a: TipoDeL, b: TipoDeL): boolean {
  if (a.clase !== b.clase) return false;
  switch (a.clase) {
    case 'primitivo':
      return b.clase === 'primitivo' && a.nombre === b.nombre;
    case 'estructura':
      return b.clase === 'estructura' && a.idEstructura === b.idEstructura;
    case 'funcion':
      return (
        b.clase === 'funcion' &&
        a.parametros.length === b.parametros.length &&
        a.parametros.every((p, i) => {
          const q = b.parametros[i];
          return q !== undefined && tiposDeLIguales(p, q);
        }) &&
        tiposDeLIguales(a.retorno, b.retorno)
      );
    case 'error':
      return true;
  }
}

export function tiposCompatibles(esperado: TipoDeL, recibido: TipoDeL): boolean {
  if (esperado.clase === 'error' || recibido.clase === 'error') return true;
  return tiposDeLIguales(esperado, recibido);
}

/** Verdadero si el tipo es una función o una estructura que guarda una función en algún campo. */
export function contieneFuncion(tipo: TipoDeL): boolean {
  if (tipo.clase === 'funcion') return true;
  if (tipo.clase === 'estructura') return tipo.campos.some((c) => contieneFuncion(c.tipo));
  return false;
}

export function esTipoComparable(tipo: TipoDeL): boolean {
  return (
    tipo.clase === 'primitivo' &&
    (tipo.nombre === 'Ent' || tipo.nombre === 'Num' || tipo.nombre === 'Bool' || tipo.nombre === 'Texto')
  );
}

export function esTipoNumerico(tipo: TipoDeL): boolean {
  return tipo.clase === 'primitivo' && (tipo.nombre === 'Ent' || tipo.nombre === 'Num');
}

export function formatearTipo(tipo: TipoDeL): string {
  switch (tipo.clase) {
    case 'primitivo':
      return tipo.nombre;
    case 'estructura':
      return tipo.nombre;
    case 'funcion': {
      const params = tipo.parametros.map(formatearTipo).join(', ');
      if (esTipoPrimitivo(tipo.retorno, 'Nada')) return `fn(${params})`;
      return `fn(${params}) -> ${formatearTipo(tipo.retorno)}`;
    }
    case 'error':
      return '<error>';
  }
}
