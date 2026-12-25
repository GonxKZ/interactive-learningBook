/** Contar a la gente que entra en una habitación vacía, que es el ejemplo de Dijkstra, escrito de varias maneras. */
export interface Variables {
  readonly esperan: number;
  readonly dentro: number;
  /** `null` hasta que se le da su primer valor. */
  readonly n: number | null;
}

export type Coordenada =
  | { readonly tipo: 'linea'; readonly linea: number }
  | { readonly tipo: 'vuelta'; readonly linea: number; readonly cual: number };

/** Un momento de la ejecución, justo antes de hacer lo que pone en la línea. */
export interface Instante {
  readonly coordenadas: readonly Coordenada[];
  readonly linea: number;
  readonly variables: Variables;
}

type Cambio = (v: Variables) => Variables;

type Sentencia =
  | { readonly tipo: 'haz'; readonly linea: number; readonly cambio: Cambio }
  | { readonly tipo: 'mientras'; readonly linea: number; readonly cuerpo: readonly Sentencia[] }
  | { readonly tipo: 'llama'; readonly linea: number; readonly cuerpo: readonly Sentencia[] }
  /** Va a otra línea si se cumple. `null` es que se va siempre. */
  | {
      readonly tipo: 'salta';
      readonly linea: number;
      readonly si: ((v: Variables) => boolean) | null;
      readonly a: number;
    };

export type IdPrograma = 'una-puerta' | 'con-saltos' | 'enredada' | 'dos-autobuses';

interface Programa {
  readonly titulo: string;
  /** El texto. La primera línea es la 1. */
  readonly lineas: readonly string[];
  /** Cuántas personas hay en la puerta antes de la primera línea. */
  readonly alEmpezar: (personas: number) => number;
  readonly cuerpo: (personas: number) => readonly Sentencia[];
}

const entra: Cambio = ({ esperan, dentro, n }) => ({ esperan: esperan - 1, dentro: dentro + 1, n });
const cuenta: Cambio = (v) => ({ ...v, n: (v.n ?? 0) + 1 });
const pone: Cambio = (v) => ({ ...v, n: 0 });
const llegan =
  (cuantos: number): Cambio =>
  (v) => ({ ...v, esperan: v.esperan + cuantos });
const igual: Cambio = (v) => v;

const haz = (linea: number, cambio: Cambio): Sentencia => ({ tipo: 'haz', linea, cambio });
const salta = (linea: number, a: number, si: ((v: Variables) => boolean) | null = null): Sentencia => ({
  tipo: 'salta',
  linea,
  si,
  a,
});
const nadie = ({ esperan }: Variables): boolean => esperan === 0;
export const sinContar = ({ dentro, n }: Variables): number => dentro - (n ?? 0);
/** Una de cada tres personas trae un niño, si queda alguien detrás. */
const traeUnNino = ({ esperan, dentro }: Variables): boolean => dentro % 3 === 1 && esperan > 0;

const yaEstanTodas = (personas: number): number => personas;

export const PROGRAMAS: Readonly<Record<IdPrograma, Programa>> = {
  'una-puerta': {
    titulo: 'Con una repetición',
    lineas: [
      'n := 0;',
      'while alguien espera do',
      '  begin entra una persona;',
      '    n := n + 1',
      '  end;',
      'se cierra la puerta',
    ],
    alEmpezar: yaEstanTodas,
    cuerpo: () => [
      haz(1, pone),
      { tipo: 'mientras', linea: 2, cuerpo: [haz(3, entra), haz(4, cuenta)] },
      haz(6, igual),
    ],
  },
  'con-saltos': {
    titulo: 'La misma repetición, con saltos',
    lineas: [
      'n := 0;',
      'otra: if nadie espera then go to fin;',
      'entra una persona;',
      'n := n + 1;',
      'go to otra;',
      'fin: se cierra la puerta',
    ],
    alEmpezar: yaEstanTodas,
    cuerpo: () => [
      haz(1, pone),
      salta(2, 6, nadie),
      haz(3, entra),
      haz(4, cuenta),
      salta(5, 2),
      haz(6, igual),
    ],
  },
  enredada: {
    titulo: 'Con saltos que se cruzan',
    lineas: [
      'n := 0;',
      'otra: if nadie espera then go to fin;',
      'entra una persona;',
      'if trae a un niño then go to otra;',
      'cuenta: n := n + 1;',
      'if queda alguien sin contar then go to cuenta;',
      'go to otra;',
      'fin: se cierra la puerta',
    ],
    alEmpezar: yaEstanTodas,
    cuerpo: () => [
      haz(1, pone),
      salta(2, 8, nadie),
      haz(3, entra),
      salta(4, 2, traeUnNino),
      haz(5, cuenta),
      salta(6, 5, (v) => sinContar(v) > 0),
      salta(7, 2),
      haz(8, igual),
    ],
  },
  'dos-autobuses': {
    titulo: 'Un procedimiento al que se llama dos veces',
    lineas: [
      'procedure abre;',
      '  while alguien espera do',
      '    begin entra una persona;',
      '      n := n + 1',
      '    end;',
      'n := 0;',
      'llega un autobús; abre;',
      'llega otro; abre',
    ],
    // Llegan después, cada autobús en su línea.
    alEmpezar: () => 0,
    cuerpo: (personas) => {
      const abre: Sentencia = { tipo: 'mientras', linea: 2, cuerpo: [haz(3, entra), haz(4, cuenta)] };
      const mitad = Math.ceil(personas / 2);
      return [
        haz(6, pone),
        haz(7, llegan(mitad)),
        { tipo: 'llama', linea: 7, cuerpo: [abre] },
        haz(8, llegan(personas - mitad)),
        { tipo: 'llama', linea: 8, cuerpo: [abre] },
      ];
    },
  },
};

export const PERSONAS_MAXIMAS = 6;

/** Todos los momentos del programa, con sus coordenadas. */
export function recorrer(programa: IdPrograma, personas: number): readonly Instante[] {
  const instantes: Instante[] = [];
  let variables: Variables = { esperan: PROGRAMAS[programa].alEmpezar(personas), dentro: 0, n: null };
  const apunta = (delante: readonly Coordenada[], linea: number): void => {
    instantes.push({ coordenadas: [...delante, { tipo: 'linea', linea }], linea, variables });
  };
  const ejecuta = (sentencias: readonly Sentencia[], delante: readonly Coordenada[]): void => {
    let lugar = 0;
    for (let una = sentencias[lugar]; una !== undefined; una = sentencias[lugar]) {
      lugar += 1;
      const { linea } = una;
      switch (una.tipo) {
        case 'haz':
          apunta(delante, linea);
          variables = una.cambio(variables);
          break;
        case 'mientras':
          for (let cual = 1; ; cual += 1) {
            const vuelta: readonly Coordenada[] = [...delante, { tipo: 'vuelta', linea, cual }];
            apunta(vuelta, linea);
            if (nadie(variables)) break;
            ejecuta(una.cuerpo, vuelta);
          }
          break;
        case 'llama':
          ejecuta(una.cuerpo, [...delante, { tipo: 'linea', linea }]);
          break;
        case 'salta': {
          apunta(delante, linea);
          const { a, si } = una;
          if (si === null || si(variables)) lugar = sentencias.findIndex((otra) => otra.linea === a);
        }
      }
    }
  };
  ejecuta(PROGRAMAS[programa].cuerpo(personas), []);
  return instantes;
}

export const comoTexto = (coordenadas: readonly Coordenada[]): string =>
  coordenadas.map((una) => (una.tipo === 'linea' ? `línea ${una.linea}` : `vuelta ${una.cual}`)).join(', ');

/** Compara dos coordenadas como se comparan las palabras de un diccionario. */
export function vaDespues(antes: readonly Coordenada[], ahora: readonly Coordenada[]): boolean {
  const numero = (una: Coordenada): number => (una.tipo === 'linea' ? una.linea : una.cual);
  for (const [cual, una] of ahora.entries()) {
    const otra = antes[cual];
    if (otra === undefined) return true;
    if (numero(una) !== numero(otra)) return numero(una) > numero(otra);
  }
  return false;
}
