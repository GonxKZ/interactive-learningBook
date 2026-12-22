/**
 * El estado de la mesa de los componentes: las mismas entidades guardadas de dos maneras a la vez.
 *
 * Arriba, un conjunto disperso por componente. Abajo, una tabla por combinación. Cada cambio se hace en
 * las dos y se cuenta lo que mueve cada una.
 */
import { barajar, crearAzar, elegir, tirarEntero } from '../../../azar/azar.ts';
import type { Azar } from '../../../azar/azar.ts';
import { COMPONENTES, lineasDe, medidas, ordenar } from './componentes.ts';
import type { Componente, Medidas, Movimiento } from './componentes.ts';
import { dispersosVacios, poner } from './dispersos.ts';
import type { Dispersos } from './dispersos.ts';
import { crear, SIN_ENTIDADES } from './entidades.ts';
import type { Entidades } from './entidades.ts';
import { mudar, sinTablas } from './tablas.ts';
import type { Tablas } from './tablas.ts';

/** De qué están hechas las entidades al empezar. */
export type Reparto =
  /** Cofres, monstruos y proyectiles: tres combinaciones. */
  | 'juego'
  /** Todas con lo mismo, y unas cuantas además con veneno: dos combinaciones. */
  | 'parecidas'
  /** Posición y velocidad en todas, y lo demás en todas las mezclas posibles. */
  | 'mezcladas';

export type Orden =
  | { readonly tipo: 'poner' | 'quitar'; readonly indice: number; readonly componente: Componente }
  | { readonly tipo: 'crear'; readonly componentes: readonly Componente[] }
  | { readonly tipo: 'destruir'; readonly indice: number }
  /** Pone el veneno a quien no lo tiene y se lo quita a quien lo tiene, a unas cuantas al azar. */
  | { readonly tipo: 'rafaga'; readonly cambios: number }
  /** Una parada de la consulta en cada manera de guardar. */
  | { readonly tipo: 'consultar' }
  /** Alguien se guarda quién es una entidad para volver a ella. */
  | { readonly tipo: 'apuntar'; readonly indice: number }
  | { readonly tipo: 'usar'; readonly apunte: number };

export type Accion = Orden | { readonly tipo: 'seguir' };

export interface Configuracion {
  readonly semilla: number;
  readonly cuantas: number;
  readonly reparto: Reparto;
  /** Lo que ocupa el dibujo: 16 bytes, o más si es una malla con todo dentro. */
  readonly bytesDeDibujo: 16 | 64;
  readonly consulta: readonly Componente[];
  /** Si los conjuntos de la consulta son de un grupo que los mantiene a la par. */
  readonly grupo: boolean;
  /** Bits de la generación. Con cero, un índice reciclado no se distingue del anterior. */
  readonly bitsDeGeneracion: 0 | 2 | 12;
  readonly guion: readonly Orden[];
}

/** Lo que lleva gastado una manera de guardar. */
export interface Cuenta {
  readonly copias: number;
  readonly bytes: number;
  /** Líneas de caché distintas de cada cambio, sumadas. */
  readonly lineas: number;
}

export const SIN_GASTO: Cuenta = { copias: 0, bytes: 0, lineas: 0 };

export const anotar = (cuenta: Cuenta, { copias, bytes, toques }: Movimiento): Cuenta => ({
  copias: cuenta.copias + copias,
  bytes: cuenta.bytes + bytes,
  lineas: cuenta.lineas + lineasDe(toques).size,
});

/** La generación que ve el programa: ninguna, si no la guarda. */
export const generacionQueVe = (
  { bitsDeGeneracion }: Pick<Configuracion, 'bitsDeGeneracion'>,
  generacion: number,
): number | null => (bitsDeGeneracion === 0 ? null : generacion);

/** Lo que alguien se ha guardado de una entidad para volver a ella. */
export interface Apunte {
  readonly indice: number;
  readonly generacion: number;
  /** A quién se refería de verdad. El programa no lo sabe; quien mira la mesa, sí. */
  readonly nacida: number;
}

/** A quién llega un apunte cuando se usa. */
export type Destino = 'la-suya' | 'nadie' | 'otra';

export interface Estado {
  readonly configuracion: Configuracion;
  readonly azar: Azar;
  readonly entidades: Entidades;
  readonly dispersos: Dispersos;
  readonly tablas: Tablas;
  /** Cuántas órdenes del guion se han cumplido. */
  readonly hechas: number;
  /** Valores escritos hasta ahora: cada uno lleva su número, y así se sabe si dos copias son la misma. */
  readonly escritos: number;
  readonly cambios: number;
  readonly gasto: { readonly dispersos: Cuenta; readonly tablas: Cuenta };
  /** Las paradas que lleva la consulta; `null` si no hay ninguna en marcha. */
  readonly consulta: number | null;
  readonly apuntes: readonly Apunte[];
  readonly ultimoUso: { readonly apunte: number; readonly destino: Destino } | null;
}

export type Lado = 'dispersos' | 'tablas';

export type Suceso =
  /** No queda nada en el guion. */
  | { readonly tipo: 'acabado' }
  | {
      readonly tipo: 'orden';
      readonly orden: 'poner' | 'quitar';
      readonly indice: number;
      readonly componente: Componente;
    }
  /** No se puede: ya lo tiene, no lo tiene, o no hay nadie en ese índice. */
  | {
      readonly tipo: 'no-procede';
      readonly motivo: 'ya-lo-tiene' | 'no-lo-tiene' | 'no-existe' | 'no-cabe';
      readonly indice: number;
      readonly componente: Componente | null;
    }
  | {
      readonly tipo: 'puesto';
      readonly indice: number;
      readonly componente: Componente;
      readonly lugar: number;
      /** Con esto ya lo tiene todo, y el grupo la va a cambiar de sitio. */
      readonly entra: boolean;
    }
  | {
      readonly tipo: 'quitado';
      readonly indice: number;
      readonly componente: Componente;
      readonly lugar: number;
      readonly tapa: number | null;
      readonly bytes: number;
    }
  | {
      readonly tipo: 'en-el-grupo';
      readonly entra: boolean;
      readonly indice: number;
      readonly cuantas: number;
      readonly bytes: number;
    }
  /** Lo de una entidad entera, que nace o muere, en todos los conjuntos en los que está. */
  | {
      readonly tipo: 'en-los-conjuntos';
      readonly orden: 'crear' | 'destruir';
      readonly cuantos: number;
      /** Lo que se copia entre todos, con lo del grupo. */
      readonly bytes: number;
      /** Lo que se copia para entrar en el grupo o salir de él; `null` si no pasa ni una cosa ni la otra. */
      readonly delGrupo: number | null;
    }
  | {
      readonly tipo: 'tabla-nueva';
      readonly tabla: number;
      readonly componentes: readonly Componente[];
      readonly encaja: boolean;
    }
  | {
      readonly tipo: 'mudanza';
      readonly indice: number;
      readonly desde: number | null;
      readonly hacia: number;
      readonly fila: number;
      readonly equipaje: number;
    }
  | {
      readonly tipo: 'hueco';
      readonly tabla: number;
      readonly fila: number;
      readonly tapa: number;
      readonly bytes: number;
    }
  | {
      readonly tipo: 'nace';
      readonly indice: number;
      /** `null` si el programa no guarda generaciones. */
      readonly generacion: number | null;
      readonly reciclada: boolean;
    }
  | { readonly tipo: 'muere'; readonly indice: number; readonly generacion: number | null }
  | { readonly tipo: 'rafaga'; readonly cambios: number; readonly dispersos: Cuenta; readonly tablas: Cuenta }
  | {
      readonly tipo: 'parada';
      readonly lado: 'dispersos';
      readonly indice: number;
      readonly encaja: boolean;
      /** A quién se ha preguntado, y quién ha dicho que no. */
      readonly preguntas: readonly Componente[];
      readonly falta: Componente | null;
      readonly conGrupo: boolean;
    }
  | {
      readonly tipo: 'parada-en-tabla';
      readonly indice: number;
      readonly tabla: number;
      readonly fila: number;
    }
  | {
      readonly tipo: 'consulta-acabada';
      readonly encontradas: number;
      readonly dispersos: number;
      readonly tablas: number;
    }
  | {
      readonly tipo: 'apuntada';
      readonly indice: number;
      readonly generacion: number | null;
      readonly apunte: number;
    }
  | {
      readonly tipo: 'usado';
      readonly indice: number;
      readonly suya: number;
      readonly ahora: number | null;
      readonly destino: Destino;
      readonly bits: number;
    };

export const LIMITES = {
  cuantas: { minimo: 1, maximo: 48 },
  /** Índices de entidad que se pueden llegar a usar. */
  indices: 64,
  cambios: { minimo: 1, maximo: 1000 },
  apuntes: 6,
} as const;

const enteroEntre = (valor: number, { minimo, maximo }: { minimo: number; maximo: number }): number =>
  Number.isFinite(valor) ? Math.min(maximo, Math.max(minimo, Math.round(valor))) : minimo;

export const cambiosPosibles = (pedidos: number): number => enteroEntre(pedidos, LIMITES.cambios);

export const medidasDe = ({ bytesDeDibujo }: Pick<Configuracion, 'bytesDeDibujo'>): Medidas =>
  medidas(bytesDeDibujo);

const DE_JUEGO: readonly [readonly Componente[], ...(readonly Componente[])[]] = [
  ['posicion', 'dibujo'],
  ['posicion', 'velocidad', 'vida', 'dibujo'],
  ['posicion', 'velocidad', 'vida', 'dibujo'],
  ['posicion', 'velocidad', 'dibujo'],
];

/** Qué componentes tiene cada entidad al empezar. */
export function combinaciones({
  reparto,
  cuantas,
  semilla,
}: Configuracion): readonly (readonly Componente[])[] {
  let azar = crearAzar(semilla);
  const lista = Array.from({ length: cuantas }, (_, cual): readonly Componente[] => {
    switch (reparto) {
      case 'juego': {
        const tirada = elegir(azar, DE_JUEGO);
        azar = tirada.azar;
        return tirada.valor;
      }
      case 'parecidas':
        return ordenar([
          'posicion',
          'velocidad',
          'vida',
          'dibujo',
          ...(cual % 4 === 0 ? ['veneno' as const] : []),
        ]);
      case 'mezcladas':
        // Los bits del número dicen cuáles de los otros tres lleva.
        return ordenar([
          'posicion',
          'velocidad',
          ...(['vida', 'dibujo', 'veneno'] as const).filter(
            (_, bit) => Math.floor(cual / 2 ** bit) % 2 === 1,
          ),
        ]);
    }
  });
  return barajar(azar, lista).valor;
}

export function iniciar(pedida: Configuracion): Estado {
  const configuracion: Configuracion = {
    ...pedida,
    cuantas: enteroEntre(pedida.cuantas, LIMITES.cuantas),
    consulta: ordenar(pedida.consulta.length === 0 ? ['posicion'] : pedida.consulta),
  };
  const { consulta, grupo, semilla } = configuracion;
  const suyas = medidasDe(configuracion);
  let entidades = SIN_ENTIDADES;
  let dispersos = dispersosVacios(grupo && consulta.length > 1 ? consulta : null);
  let tablas = sinTablas(consulta);
  let escritos = 0;
  for (const componentes of combinaciones(configuracion)) {
    const nacida = crear(entidades);
    const { indice } = nacida.entidad;
    entidades = nacida.entidades;
    const valores: Partial<Record<Componente, number>> = {};
    for (const componente of componentes) {
      valores[componente] = escritos;
      dispersos = poner(dispersos, { indice, componente, valor: escritos }, suyas).dispersos;
      escritos += 1;
    }
    tablas = mudar(tablas, indice, valores, suyas).tablas;
  }
  return {
    configuracion,
    azar: crearAzar(semilla + 1),
    entidades,
    dispersos,
    tablas,
    hechas: 0,
    escritos,
    cambios: 0,
    gasto: { dispersos: SIN_GASTO, tablas: SIN_GASTO },
    consulta: null,
    apuntes: [],
    ultimoUso: null,
  };
}

/** Una entidad viva al azar. */
export function unaViva({ azar, entidades }: Pick<Estado, 'azar' | 'entidades'>) {
  const { azar: siguiente, valor } = tirarEntero(azar, 0, Math.max(0, entidades.vivas - 1));
  return { azar: siguiente, indice: entidades.lista[valor]?.indice ?? null };
}

export const tieneTodo = (dispersos: Dispersos, de: readonly Componente[], indice: number): boolean =>
  de.every((uno) => (dispersos.conjuntos[uno].dispersa[indice] ?? null) !== null);

export const TODOS = COMPONENTES;
