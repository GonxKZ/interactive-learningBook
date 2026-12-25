/** Las coordenadas con las que Dijkstra describe por dónde va un programa, y lo que pasa con ellas al saltar. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { PERSONAS_MAXIMAS, PROGRAMAS, comoTexto, recorrer, sinContar, vaDespues } from './programas.ts';
import type { IdPrograma, Instante } from './programas.ts';

export interface Configuracion {
  readonly programa: IdPrograma;
  readonly personas: number;
}

export interface Estado extends Configuracion {
  /** Todos los momentos por los que ha pasado, del primero al de ahora. */
  readonly vistos: readonly Instante[];
  readonly fin: boolean;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'cambia-el-programa'; readonly programa: IdPrograma }
  | { readonly tipo: 'cambia-las-personas'; readonly personas: number };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | ({ readonly tipo: 'llega'; readonly instante: Instante; readonly veces: number } & ConPiezas)
  | ({ readonly tipo: 'acaba'; readonly dentro: number; readonly n: number } & ConPiezas)
  | ({ readonly tipo: 'vuelve-a-empezar' } & ConPiezas)
  | { readonly tipo: 'ya-esta' };

const acotar = (personas: number): number =>
  Number.isFinite(personas) ? Math.min(PERSONAS_MAXIMAS, Math.max(1, Math.trunc(personas))) : 1;

function empezar({ programa, personas }: Configuracion): Estado {
  const justas = acotar(personas);
  return { programa, personas: justas, vistos: recorrer(programa, justas).slice(0, 1), fin: false };
}

const claveDe = ({ coordenadas }: Instante): string => comoTexto(coordenadas);

/** Los momentos que han tenido las coordenadas de ahora, con el de ahora. */
export function iguales({ vistos }: Estado): readonly Instante[] {
  const ahora = vistos.at(-1);
  return ahora === undefined ? [] : vistos.filter((otro) => claveDe(otro) === claveDe(ahora));
}

/** Por cuántos momentos ha pasado el sitio más repetido. */
export const lasMasRepetidas = ({ vistos }: Estado): number =>
  Math.max(...vistos.map((uno) => vistos.filter((otro) => claveDe(otro) === claveDe(uno)).length));

/** Cuántas personas había sin contar cada vez que se ha pasado por una línea. */
export const sinContarEn = ({ vistos }: Estado, linea: number): readonly number[] =>
  [...new Set(vistos.filter((uno) => uno.linea === linea).map(({ variables }) => sinContar(variables)))].sort(
    (a, b) => a - b,
  );

const ORDINALES: readonly string[] = ['', 'primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta'];

const SUELTA = { padre: null, partes: [], relaciones: [] };

function examinar(estado: Estado, id: string): PiezaViva | null {
  const ahora = estado.vistos.at(-1);
  if (ahora === undefined) return null;
  const { lineas, titulo } = PROGRAMAS[estado.programa];
  const linea = (lineas[ahora.linea - 1] ?? '').trim();
  const { esperan, dentro, n } = ahora.variables;
  const faltan = sinContar(ahora.variables);
  const parte = /^coordenadas\/(0|[1-9]\d*)$/u.exec(id)?.[1];
  if (parte !== undefined) {
    const una = ahora.coordenadas[Number(parte)];
    if (una === undefined) return null;
    const ultima = Number(parte) === ahora.coordenadas.length - 1;
    return {
      ...SUELTA,
      id: `coordenadas/${parte}`,
      padre: 'coordenadas',
      nombre: una.tipo === 'linea' ? 'Un índice textual' : 'Un índice dinámico',
      ingles: una.tipo === 'linea' ? 'textual index' : 'dynamic index',
      valor: una.tipo === 'linea' ? `línea ${una.linea}` : `vuelta ${una.cual}`,
      explicacion:
        una.tipo === 'vuelta'
          ? `Cuenta las veces que se ha entrado en la repetición de la línea ${una.linea}. El programa no lo escribe ni lo puede cambiar.`
          : ultima
            ? 'El sitio del texto en el que está el programa.'
            : 'La línea desde la que se ha llamado al procedimiento. Allí se volverá.',
    };
  }
  switch (id) {
    case 'programa':
      return {
        ...SUELTA,
        id,
        nombre: 'El programa',
        valor: `línea ${ahora.linea}, \`${linea}\``,
        explicacion: `${titulo}. Lo que pone en la línea todavía no se ha hecho.`,
        relaciones: [
          { tipo: 'controla', hacia: 'variables', explicacion: 'Cada línea cambia una o ninguna.' },
        ],
      };
    case 'coordenadas':
      return {
        ...SUELTA,
        id,
        nombre: 'Las coordenadas',
        valor: comoTexto(ahora.coordenadas),
        explicacion:
          'Dicen por dónde va el programa sin mirar ninguna variable. Se leen de fuera adentro, y el último índice es la línea en la que está.',
        partes: ahora.coordenadas.map((_, cual) => `coordenadas/${cual}`),
        relaciones: [{ tipo: 'describe', hacia: 'programa', explicacion: 'Dicen en qué momento está.' }],
      };
    case 'veces': {
      const cuantas = iguales(estado).length;
      return {
        ...SUELTA,
        id,
        nombre: 'Momentos con estas coordenadas',
        valor: cuantas === 1 ? 'solo este' : `${cuantas}, contando este`,
        explicacion:
          cuantas === 1
            ? 'Hasta ahora, con las coordenadas basta para saber de qué momento se habla.'
            : 'Las coordenadas ya no bastan. Hay varios momentos que se llaman igual.',
      };
    }
    case 'reloj':
      return {
        ...SUELTA,
        id,
        nombre: 'Los pasos que lleva',
        valor: String(estado.vistos.length - 1),
        explicacion:
          'Este número no se repite nunca, y tampoco sirve de mucho. No dice en qué parte del programa se está.',
      };
    case 'variables':
      return {
        ...SUELTA,
        id,
        nombre: 'La habitación',
        valor: `esperan ${esperan}, hay ${dentro} dentro y \`n\` ${n === null ? 'no vale nada' : `vale ${n}`}`,
        explicacion:
          n === null
            ? 'Nadie le ha dado un valor a `n` todavía.'
            : faltan === 0
              ? 'Ahora `n` es la gente que hay dentro.'
              : `Hay ${faltan === 1 ? 'una persona' : `${faltan} personas`} dentro sin contar, así que \`n\` no dice la verdad.`,
      };
    default:
      return null;
  }
}

const RAICES: readonly IdPieza[] = ['programa', 'coordenadas', 'veces', 'reloj', 'variables'];

const todas = (estado: Estado): readonly IdPieza[] =>
  RAICES.flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  [...new Set([...todas(antes), ...todas(ahora)])].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  const { programa, personas, vistos, fin } = estado;
  if (fin) return { estado, sucesos: [{ tipo: 'ya-esta' }] };
  const instante = recorrer(programa, personas)[vistos.length];
  if (instante === undefined) {
    const { dentro, n } = vistos.at(-1)?.variables ?? { dentro: 0, n: null };
    return { estado: { ...estado, fin: true }, sucesos: [{ tipo: 'acaba', dentro, n: n ?? 0, piezas: [] }] };
  }
  const siguiente: Estado = { ...estado, vistos: [...vistos, instante] };
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'llega',
        instante,
        veces: iguales(siguiente).length,
        piezas: cambiadas(estado, siguiente),
      },
    ],
  };
}

function volverAEmpezar(estado: Estado, nueva: Partial<Configuracion>): Transicion<Estado, Suceso> {
  const siguiente = empezar({ ...estado, ...nueva });
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'vuelve-a-empezar', piezas: cambiadas(estado, siguiente) }],
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-indice-textual-de-dijkstra',
  iniciar: empezar,
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'sigue':
        return seguir(estado);
      case 'cambia-el-programa':
        return volverAEmpezar(estado, { programa: accion.programa });
      case 'cambia-las-personas':
        return volverAEmpezar(estado, { personas: accion.personas });
    }
  },
  siguiente: ({ fin }) => (fin ? null : { tipo: 'sigue' }),
  describir: (accion, { programa, vistos }) => {
    switch (accion.tipo) {
      case 'cambia-el-programa':
        return `Pasa a otro programa, «${PROGRAMAS[accion.programa].titulo}»`;
      case 'cambia-las-personas':
        return `Empieza con ${acotar(accion.personas)} en la puerta`;
      case 'sigue': {
        const linea = vistos.at(-1)?.linea ?? 1;
        return `Ejecuta la línea ${linea}, \`${(PROGRAMAS[programa].lineas[linea - 1] ?? '').trim()}\``;
      }
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'llega': {
        const { instante, veces, piezas } = suceso;
        const donde = comoTexto(instante.coordenadas);
        const cuantas =
          veces === 1
            ? 'No se había pasado por ahí.'
            : `Es la ${ORDINALES[veces] ?? `${veces}.ª`} vez que las coordenadas son esas.`;
        return { texto: `Ahora está en ${donde}. ${cuantas}`, piezas };
      }
      case 'acaba':
        return {
          texto: `El programa acaba con ${suceso.dentro} dentro y \`n\` igual a ${suceso.n}.`,
        };
      case 'vuelve-a-empezar':
        return { texto: 'Se vacía la habitación y se empieza otra vez.', piezas: suceso.piezas };
      case 'ya-esta':
        return { texto: 'El programa ya ha acabado.' };
    }
  },
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'dos momentos distintos no tienen las mismas coordenadas',
      seCumple: (estado) => lasMasRepetidas(estado) === 1,
      exigible: ({ programa }) => programa === 'una-puerta' || programa === 'dos-autobuses',
    },
    {
      nombre: 'las coordenadas van siempre hacia delante',
      seCumple: ({ vistos }) =>
        vistos.every((uno, cual) => {
          const antes = vistos[cual - 1];
          return antes === undefined || vaDespues(antes.coordenadas, uno.coordenadas);
        }),
      exigible: ({ programa }) => programa === 'una-puerta' || programa === 'dos-autobuses',
    },
    {
      nombre: 'la línea dice cuántas personas hay sin contar',
      seCumple: (estado) =>
        PROGRAMAS[estado.programa].lineas.every((_, cual) => sinContarEn(estado, cual + 1).length <= 1),
      exigible: ({ programa }) => programa !== 'enredada',
    },
  ],
};
