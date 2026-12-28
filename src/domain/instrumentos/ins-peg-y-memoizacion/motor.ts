/** Una lectura vuelta a vuelta: qué reglas esperan, cuántas veces se ha hecho cada una en cada letra y qué hay apuntado. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Motor, Narracion, PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { leer, REGLAS } from './lectura.ts';
import type { Lectura, Llamada, Regla, Vuelta } from './lectura.ts';

export interface Configuracion {
  readonly texto: string;
  readonly conApuntes: boolean;
}
export interface Estado extends Configuracion {
  /** Cuántas vueltas se han dado. */
  readonly hechas: number;
}
/** `acabar` sigue hasta que termina la regla de más adentro de las que esperan. */
export type Accion = 'paso' | 'acabar';
export type Suceso = Vuelta | { readonly tipo: 'acabada' };

/** La misma lectura se consulta en cada paso. Solo depende del texto y de si se apunta. */
const lecturas = new Map<string, Lectura>();
export function lecturaDe({ texto, conApuntes }: Configuracion): Lectura {
  const clave = `${String(conApuntes)} ${texto}`;
  const sabida = lecturas.get(clave) ?? leer(texto, conApuntes);
  if (lecturas.size > 50) lecturas.clear();
  lecturas.set(clave, sabida);
  return sabida;
}

export interface Casilla extends Llamada {
  /** Cuántas veces se ha empezado la regla en esa letra. */
  readonly hecha: number;
  /** Cuántas veces ha bastado con mirar el apunte. */
  readonly mirada: number;
  /** Lo que ha dado: la letra en la que se queda, `null` si no encaja, y `undefined` si aún no ha acabado. */
  readonly fin: number | null | undefined;
  readonly alFinal: boolean;
  readonly espera: boolean;
}

export interface EnLaMesa {
  readonly casillas: readonly Casilla[];
  readonly llamadas: number;
  readonly miradas: number;
  /** Las que esperan, de fuera adentro. */
  readonly esperan: readonly Llamada[];
  readonly ultima: Vuelta | null;
}

const misma = (una: Llamada, otra: Llamada): boolean => una.regla === otra.regla && una.letra === otra.letra;

export function ver(estado: Estado): EnLaMesa {
  const vueltas = lecturaDe(estado).vueltas.slice(0, Math.max(0, estado.hechas));
  const ultima = vueltas.at(-1) ?? null;
  const esperan = ultima?.esperan ?? [];
  const empezadas = vueltas.flatMap(({ empiezan }) => empiezan);
  const letras = Array.from({ length: estado.texto.length + 1 }, (_, letra) => letra);
  const casillas = REGLAS.flatMap((regla) =>
    letras.flatMap((letra): readonly Casilla[] => {
      const esta = { regla, letra };
      const suyas = vueltas.filter((vuelta) => misma(vuelta, esta));
      const hecha = empezadas.filter((llamada) => misma(llamada, esta)).length;
      if (hecha === 0) return [];
      return [
        {
          ...esta,
          hecha,
          mirada: suyas.filter(({ apuntada }) => apuntada).length,
          fin: suyas.at(-1)?.fin,
          alFinal: suyas.at(-1)?.alFinal ?? false,
          espera: esperan.some((llamada) => misma(llamada, esta)),
        },
      ];
    }),
  );
  return {
    casillas,
    llamadas: empezadas.length,
    miradas: vueltas.filter(({ apuntada }) => apuntada).length,
    esperan,
    ultima,
  };
}

export const idDe = ({ regla, letra }: Llamada): IdPieza => `casilla-${regla}-${letra}`;

const seQueda = ({ fin, alFinal }: Pick<Vuelta, 'fin' | 'alFinal'>): string =>
  fin === null ? 'no encaja' : `deja la lectura en la letra ${fin}${alFinal ? ', que es el final' : ''}`;

/** Lo que pide cada regla, dicho en una frase. */
const QUE_LEE: Readonly<Record<Regla, string>> = {
  disyuncion: 'Lee una `conjuncion`, y otras más si van detrás de un `or`',
  conjuncion: 'Lee una `comparacion`, y otras más si van detrás de un `and`',
  comparacion: 'Lee una `suma`, y otras más si van detrás de un `<`',
  suma: 'Lee un `atomo`, y otros más si van detrás de un `+`',
  atomo: 'Lee un número, o lo que haya entre dos paréntesis',
};

function contar(vuelta: Vuelta): string {
  const { regla, letra, fin, apuntada, empiezan, seTira } = vuelta;
  const quien = `\`${regla}\``;
  const acaba = apuntada
    ? `${quien} ya está apuntada en la letra ${letra}: ${seQueda(vuelta)}. No se vuelve a hacer.`
    : empiezan.length > 1
      ? `Empiezan ${empiezan.length} reglas, una dentro de otra. La última, ${quien}, lee desde la letra ${letra} y ${seQueda(vuelta)}.`
      : `${quien} lee desde la letra ${letra} y ${seQueda(vuelta)}.`;
  if (seTira === null) return acaba;
  return fin === null
    ? `${acaba} \`${seTira.quien}\` prueba con su segunda forma, que empieza igual.`
    : `${acaba} Detrás no hay \`${seTira.falta}\`, así que \`${seTira.quien}\` tira lo leído y lo vuelve a pedir.`;
}

/** Las que cambian en una vuelta: las que empiezan, la que acaba, quien la esperaba y la cuenta. */
const tocadas = (vuelta: Vuelta): readonly IdPieza[] => {
  const { empiezan, esperan } = vuelta;
  const quienEsperaba = [esperan.at(-1), esperan.at(-Math.max(1, empiezan.length))].flatMap(
    (una) => una ?? [],
  );
  return [...new Set([...quienEsperaba, ...empiezan, vuelta].map(idDe)), 'llamadas'];
};

const esVuelta = (suceso: Suceso): suceso is Vuelta => 'regla' in suceso;

const cifra = (nombre: string, valor: number | string) =>
  ({ nombre, valor: String(valor), categoria: 'implementacion' }) as const;
const veces = (cuantas: number): string => (cuantas === 1 ? 'una vez' : `${cuantas} veces`);

function examinarCasilla(mesa: EnLaMesa, casilla: Casilla, conApuntes: boolean): PiezaViva {
  const { regla, letra, hecha, mirada, fin, alFinal, espera } = casilla;
  const lugar = mesa.esperan.findIndex((llamada) => misma(llamada, casilla));
  const dentro = lugar === -1 ? undefined : mesa.esperan[lugar + 1];
  const espera2: readonly RelacionViva[] =
    dentro === undefined
      ? []
      : [{ tipo: 'espera', hacia: idDe(dentro), explicacion: 'No sigue hasta que esa termine.' }];
  return {
    id: idDe(casilla),
    padre: null,
    nombre: `\`${regla}\` en la letra ${letra}`,
    valor:
      fin === undefined
        ? 'empezada'
        : `hecha ${veces(hecha)}, ${fin === null ? 'y no encaja' : `hasta la letra ${fin}`}`,
    explicacion: `${QUE_LEE[regla]}. ${
      fin === undefined
        ? 'Todavía no ha acabado.'
        : espera && !conApuntes
          ? `La vez anterior, ${seQueda({ fin, alFinal })}. Se está haciendo otra vez.`
          : `Aquí ${seQueda({ fin, alFinal })}${conApuntes ? ', y queda apuntado' : ''}.`
    }`,
    cifras: conApuntes ? [cifra('mirada en los apuntes', veces(mirada))] : [],
    partes: [],
    relaciones: espera2,
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-peg-y-memoizacion',

  iniciar: ({ texto, conApuntes }) => ({ texto, conApuntes, hechas: 0 }),

  reducir: (estado, accion) => {
    const { vueltas } = lecturaDe(estado);
    const { hechas } = estado;
    const [siguiente] = vueltas.slice(hechas);
    if (siguiente === undefined) return { estado, sucesos: [{ tipo: 'acabada' }] };
    if (accion === 'paso') return { estado: { ...estado, hechas: hechas + 1 }, sucesos: [siguiente] };
    // La de más adentro acaba cuando queda una menos esperando.
    const cuantas = vueltas[hechas - 1]?.esperan.length ?? 0;
    const hasta = vueltas.findIndex(({ esperan }, i) => i >= hechas && esperan.length < cuantas);
    const luego = hasta === -1 ? vueltas.length : hasta + 1;
    return { estado: { ...estado, hechas: luego }, sucesos: vueltas.slice(hechas, luego) };
  },

  siguiente: (estado) => (estado.hechas < lecturaDe(estado).vueltas.length ? 'paso' : null),

  describir: (accion, estado) => {
    const { vueltas } = lecturaDe(estado);
    const vuelta = vueltas[estado.hechas];
    if (vuelta === undefined) return 'No queda nada por leer';
    if (accion === 'paso')
      return `${vuelta.apuntada ? 'Mirar el apunte de' : 'Acabar'} \`${vuelta.regla}\` en la letra ${vuelta.letra}`;
    const dentro = vueltas[estado.hechas - 1]?.esperan.at(-1);
    return dentro === undefined
      ? 'Leer hasta el final'
      : `Seguir hasta acabar \`${dentro.regla}\` en la letra ${dentro.letra}`;
  },

  narrar: (suceso): Narracion =>
    esVuelta(suceso)
      ? { texto: contar(suceso), piezas: tocadas(suceso) }
      : { texto: 'Ya está leído entero.' },

  piezas: (estado) => ['texto', ...ver(estado).casillas.map(idDe), 'llamadas'],

  examinar: (estado, id): PiezaViva | null => {
    const mesa = ver(estado);
    if (id === 'texto') {
      return {
        id,
        padre: null,
        nombre: 'Lo que se lee',
        valor: `\`${estado.texto}\``,
        explicacion: 'No cambia en toda la lectura. Por eso una regla da siempre lo mismo en la misma letra.',
        partes: [],
        relaciones: [],
      };
    }
    if (id === 'llamadas') {
      return {
        id,
        padre: null,
        nombre: 'Reglas empezadas',
        valor: String(mesa.llamadas),
        explicacion: estado.conApuntes
          ? 'Cada una se hace como mucho una vez en cada letra. Lo demás se mira en los apuntes.'
          : 'Cada paréntesis multiplica por ocho las de dentro. Hay tres reglas que leen dos veces lo mismo.',
        cifras: estado.conApuntes ? [cifra('apuntes mirados', mesa.miradas)] : [],
        partes: [],
        relaciones: [],
      };
    }
    const casilla = mesa.casillas.find((una) => idDe(una) === id);
    return casilla === undefined ? null : examinarCasilla(mesa, casilla, estado.conApuntes);
  },

  invariantes: [
    {
      nombre: 'nunca se han dado más vueltas de las que hay',
      seCumple: (estado) => estado.hechas >= 0 && estado.hechas <= lecturaDe(estado).vueltas.length,
    },
    {
      nombre: 'ninguna regla se hace dos veces en la misma letra',
      exigible: ({ conApuntes }) => conApuntes,
      seCumple: (estado) => ver(estado).casillas.every(({ hecha }) => hecha <= 1),
    },
  ],
};
