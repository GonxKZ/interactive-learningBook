/** Rellena una tabla en el orden elegido, turno a turno, y al final vuelve desde la respuesta por donde se ha llegado. */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Orden } from './orden.ts';
import { turnosDe } from './orden.ts';
import { examinar, idDe } from './piezas.ts';
import type { Problema, Tabla } from './problemas.ts';
import { solucionDe, tablaDe } from './problemas.ts';
import { casillas as tantas, conMayuscula, enumerar } from './texto.ts';

export interface Configuracion {
  readonly problema: Problema;
  readonly orden: Orden;
}

export interface Estado extends Configuracion {
  readonly tabla: Tabla;
  readonly turnos: readonly (readonly number[])[];
  /** Cuántos turnos han pasado ya. */
  readonly dados: number;
  /** Se ha vuelto por el camino. Es lo último. */
  readonly vuelta: boolean;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso =
  | { readonly tipo: 'calcula'; readonly casillas: readonly CasillaCalculada[] }
  | { readonly tipo: 'vuelve'; readonly solucion: string }
  | { readonly tipo: 'ya-esta' };

interface CasillaCalculada {
  readonly id: string;
  readonly pregunta: string;
  readonly valor: number;
  readonly como: string | null;
}

/** Lo que admite cada tabla, para que quepa en la página. */
export const TOPES = { letras: 8, cabe: 12, cosas: 5, numeros: 10, mayor: 99 } as const;

const entre = (minimo: number, numero: number, maximo: number): number =>
  Math.min(maximo, Math.max(minimo, Number.isFinite(numero) ? Math.trunc(numero) : minimo));

function acotar(problema: Problema): Problema {
  switch (problema.tipo) {
    case 'edicion':
      return {
        ...problema,
        de: Array.from(problema.de).slice(0, TOPES.letras).join(''),
        a: Array.from(problema.a).slice(0, TOPES.letras).join(''),
      };
    case 'mochila':
      return {
        ...problema,
        cabe: entre(1, problema.cabe, TOPES.cabe),
        cosas: problema.cosas.slice(0, TOPES.cosas).map(({ pesa, vale }) => ({
          pesa: entre(1, pesa, TOPES.mayor),
          vale: entre(1, vale, TOPES.mayor),
        })),
      };
    case 'creciente':
      return {
        ...problema,
        numeros: problema.numeros.slice(0, TOPES.numeros).map((numero) => entre(0, numero, TOPES.mayor)),
      };
  }
}

function calculada({ tabla: { casillas } }: Estado, lugar: number): readonly CasillaCalculada[] {
  const casilla = casillas[lugar];
  if (casilla === undefined) return [];
  const { pregunta, valor, gana, llegadas } = casilla;
  return [
    { id: idDe(casilla), pregunta, valor, como: gana === null ? null : (llegadas[gana]?.como ?? null) },
  ];
}

const contarUna = ({ pregunta, valor, como }: CasillaCalculada): string =>
  `${conMayuscula(pregunta)}, ${valor}${como === null ? '' : `, ${como}`}.`;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-tabla-dinamica',
  iniciar: ({ problema, orden }) => {
    const acotado = acotar(problema);
    const tabla = tablaDe(acotado);
    return { problema: acotado, orden, tabla, turnos: turnosDe(tabla, orden), dados: 0, vuelta: false };
  },
  reducir: (estado) => {
    const turno = estado.turnos[estado.dados];
    if (turno !== undefined) {
      return {
        estado: { ...estado, dados: estado.dados + 1 },
        sucesos: [{ tipo: 'calcula', casillas: turno.flatMap((lugar) => calculada(estado, lugar)) }],
      };
    }
    return estado.vuelta
      ? { estado, sucesos: [{ tipo: 'ya-esta' }] }
      : {
          estado: { ...estado, vuelta: true },
          sucesos: [{ tipo: 'vuelve', solucion: solucionDe(estado.problema, estado.tabla) }],
        };
  },
  siguiente: ({ vuelta }) => (vuelta ? null : { tipo: 'seguir' }),
  describir: (_, { tabla, turnos, dados, vuelta }) => {
    const turno = turnos[dados];
    const [primera] = turno ?? [];
    if (turno === undefined || primera === undefined) {
      return vuelta ? 'Ya no queda nada por hacer' : 'Se vuelve desde la respuesta';
    }
    return turno.length === 1
      ? `Se calcula ${tabla.casillas[primera]?.pregunta ?? ''}`
      : `Se calculan ${tantas(turno.length)} a la vez`;
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'calcula': {
        const [una, ...otras] = suceso.casillas;
        return {
          texto:
            una === undefined
              ? 'No hay ninguna casilla que calcular.'
              : otras.length === 0
                ? contarUna(una)
                : `${tantas(suceso.casillas.length)} a la vez, ${enumerar(suceso.casillas.map(({ valor }) => String(valor)))}. Ninguna necesita a otra de las que se están calculando.`,
          piezas: [...suceso.casillas.map(({ id }) => id), 'cuenta'],
        };
      }
      case 'vuelve':
        return { texto: `Se vuelve por donde se ha llegado. ${suceso.solucion}`, piezas: ['solucion'] };
      case 'ya-esta':
        return { texto: 'La tabla está rellena. Prueba con otro orden o con otros datos.' };
    }
  },
  piezas: () => ['tabla', 'cuenta', 'solucion'],
  examinar,
  invariantes: [
    {
      nombre: 'cuando le toca a una casilla, las que necesita ya están escritas',
      seCumple: ({ tabla: { casillas }, turnos, dados }) => {
        const escritas = new Set(casillas.flatMap(({ dada }, lugar) => (dada ? [lugar] : [])));
        return turnos.slice(0, dados).every((turno) => {
          const bien = turno.every((lugar) =>
            (casillas[lugar]?.llegadas ?? []).every(({ desde }) => escritas.has(desde)),
          );
          for (const lugar of turno) escritas.add(lugar);
          return bien;
        });
      },
    },
    {
      nombre: 'cada casilla tiene la mejor de sus llegadas',
      seCumple: ({ problema, tabla: { casillas } }) =>
        casillas.every(({ valor, sola, llegadas }) => {
          const suyas = llegadas.map(({ desde, suma }) => (casillas[desde]?.valor ?? 0) + suma);
          if (sola !== null) suyas.push(sola);
          return valor === (problema.tipo === 'edicion' ? Math.min(...suyas) : Math.max(...suyas));
        }),
    },
  ],
};
