/** El analizador léxico, ficha a ficha (`ins-lexer-de-l`). */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { PiezaViva } from '../laboratorios/nucleo/motor.ts';
import { codigo, enumerar, type ErrorDeL } from './errores.ts';
import type { Ficha, ReglaLexica } from './fichas.ts';
import { numeroDe, pieza, type MotorDeL } from './guion.ts';
import { avanzar, leerPaso, type Candidata, type PasoLexico } from './lexico.ts';
import { examinarError, idsDeErrores } from './piezas-de-error.ts';
import { PRINCIPIO, decirPosicion, trozoDe, type Posicion } from './posicion.ts';

export interface EstadoLexico {
  /** El programa en NFC. */
  readonly texto: string;
  readonly cursor: Posicion;
  /** Acaban en `fin` cuando se ha leído todo. */
  readonly fichas: readonly Ficha[];
  readonly errores: readonly ErrorDeL[];
  /** Las reglas que encajaban en el último paso, con la ganadora la primera. */
  readonly candidatas: readonly Candidata[];
}

export type SucesoLexico =
  | {
      readonly tipo: 'leida';
      readonly ficha: Ficha;
      readonly candidatas: readonly Candidata[];
      /** Los espacios y comentarios que ha saltado antes. */
      readonly saltado: string;
    }
  | { readonly tipo: 'error'; readonly error: ErrorDeL }
  | { readonly tipo: 'acabado' };

export const NOMBRE_DE_REGLA_LEXICA: Readonly<Record<ReglaLexica, string>> = {
  'palabra-reservada': 'palabra reservada',
  'palabra-blanda': 'palabra blanda',
  nombre: 'nombre',
  real: 'número con decimales',
  entero: 'número entero',
  texto: 'texto',
  simbolo: 'símbolo',
};

const haAcabado = ({ fichas }: EstadoLexico): boolean => fichas.at(-1)?.clase === 'fin';

function queEs({ clase, regla, valor }: Ficha): string {
  if (regla === null)
    return 'Marca el final del programa. Así el analizador sintáctico no tiene que preguntar si queda algo.';
  if (regla === 'palabra-blanda') {
    return 'Es un nombre corriente, salvo detrás de una expresión completa: ahí hace de operador.';
  }
  if (regla === 'palabra-reservada') return 'Es una palabra de L, y ningún nombre se puede llamar así.';
  if (regla === 'simbolo') return 'Es un símbolo de L.';
  if (clase === 'nombre') return 'Es un nombre. A qué se refiere lo dirá el resolutor de nombres.';
  return clase === 'texto' ? `Vale el texto ${codigo(String(valor))}.` : `Vale ${codigo(String(valor))}.`;
}

function porQueGana([ganadora, ...otras]: readonly Candidata[]): string {
  const [segunda] = otras;
  if (ganadora === undefined) return '';
  if (segunda === undefined) return ` Solo encajaba la regla de ${NOMBRE_DE_REGLA_LEXICA[ganadora.regla]}.`;
  const nombres = enumerar(otras.map(({ regla }) => NOMBRE_DE_REGLA_LEXICA[regla]));
  return segunda.lexema.length === ganadora.lexema.length
    ? ` También encajaba como ${nombres}, con las mismas letras. Gana ${NOMBRE_DE_REGLA_LEXICA[ganadora.regla]}, que va antes.`
    : ` También encajaba ${codigo(segunda.lexema)} como ${NOMBRE_DE_REGLA_LEXICA[segunda.regla]}, pero cubre menos texto.`;
}

function contarSaltado(saltado: string): string {
  if (saltado === '') return '';
  return saltado.includes('#') ? 'Salta el comentario. ' : 'Salta los espacios. ';
}

const examinarFicha = (id: IdPieza, ficha: Ficha): PiezaViva =>
  pieza({
    id,
    nombre: ficha.regla === null ? 'Final' : `Ficha de ${NOMBRE_DE_REGLA_LEXICA[ficha.regla]}`,
    valor: ficha.regla === null ? 'fin' : codigo(ficha.lexema),
    explicacion: queEs(ficha),
    cifras: [
      { nombre: 'empieza en', valor: decirPosicion(ficha.tramo.inicio), categoria: 'implementacion' },
      {
        nombre: 'ocupa',
        valor: `${ficha.tramo.fin.desplazamiento - ficha.tramo.inicio.desplazamiento} B`,
        categoria: 'implementacion',
        matiz: 'en UTF-8',
      },
    ],
  });

function examinarCandidata(id: IdPieza, { regla, lexema }: Candidata, lugar: number): PiezaViva {
  return pieza({
    id,
    padre: 'cursor',
    nombre: `Regla de ${NOMBRE_DE_REGLA_LEXICA[regla]}`,
    valor: codigo(lexema),
    explicacion:
      lugar === 0
        ? 'Ha ganado: es la que cubre más texto y, a igual longitud, la que va antes en la lista.'
        : 'Encajaba en el mismo sitio y ha perdido.',
  });
}

const aplicar = (estado: EstadoLexico, { ficha, errores, fin, candidatas }: PasoLexico): EstadoLexico => ({
  ...estado,
  cursor: fin,
  fichas: ficha === null ? estado.fichas : [...estado.fichas, ficha],
  errores: [...estado.errores, ...errores],
  candidatas,
});

export const motorLexico: MotorDeL<{ readonly fuente: string }, EstadoLexico, 'paso', SucesoLexico> = {
  id: 'ins-lexer-de-l',

  iniciar: ({ fuente }) => ({
    texto: fuente.normalize('NFC'),
    cursor: PRINCIPIO,
    fichas: [],
    errores: [],
    candidatas: [],
  }),

  reducir: (estado) => {
    if (haAcabado(estado)) return { estado, sucesos: [{ tipo: 'acabado' }] };
    const paso = leerPaso(estado.texto, estado.cursor);
    const { ficha, candidatas } = paso;
    const saltado = trozoDe(estado.texto, paso.saltado);
    const errores = paso.errores.map((error) => ({ tipo: 'error', error }) as const);
    const leida = ficha === null ? [] : [{ tipo: 'leida', ficha, candidatas, saltado } as const];
    return { estado: aplicar(estado, paso), sucesos: [...leida, ...errores] };
  },

  siguiente: (estado) => (haAcabado(estado) ? null : 'paso'),

  describir: (_, estado) => {
    if (haAcabado(estado)) return 'No queda nada por leer';
    return `Leer la ficha siguiente, desde la ${decirPosicion(estado.cursor)}`;
  },

  narrar: (suceso) => {
    if (suceso.tipo === 'acabado') return { texto: 'El programa ya está partido entero.' };
    if (suceso.tipo === 'error') return { texto: suceso.error.mensaje };
    const { ficha, candidatas, saltado } = suceso;
    const antes = contarSaltado(saltado);
    if (ficha.regla === null) return { texto: `${antes}No queda texto: pone la ficha del final.` };
    const nombre = NOMBRE_DE_REGLA_LEXICA[ficha.regla];
    return { texto: `${antes}Lee ${codigo(ficha.lexema)}, ${nombre}.${porQueGana(candidatas)}` };
  },

  piezas: ({ fichas, errores }) => [
    'cursor',
    ...fichas.map((_, i) => `ficha-${i}`),
    ...idsDeErrores(errores),
  ],

  examinar: (estado, id) => {
    const { cursor, texto, fichas, errores, candidatas } = estado;
    if (id === 'cursor') {
      const { length } = fichas;
      return pieza({
        id,
        nombre: 'Cursor',
        valor: decirPosicion(cursor),
        explicacion: haAcabado(estado)
          ? 'Ha llegado al final del programa.'
          : `Lo que hay a su izquierda ya está leído. Quedan ${Array.from(texto.slice(cursor.indice)).length} caracteres.`,
        cifras: [{ nombre: 'byte', valor: String(cursor.desplazamiento), categoria: 'implementacion' }],
        partes: candidatas.map((_, i) => `candidata-${i}`),
        relaciones:
          length === 0
            ? []
            : [
                {
                  tipo: 'apunta',
                  hacia: `ficha-${length - 1}`,
                  explicacion: 'La última ficha que ha salido.',
                },
              ],
      });
    }
    const deFicha = numeroDe(id, 'ficha');
    const ficha = deFicha === null ? undefined : fichas[deFicha];
    if (ficha !== undefined) return examinarFicha(id, ficha);
    const deCandidata = numeroDe(id, 'candidata');
    const candidata = deCandidata === null ? undefined : candidatas[deCandidata];
    if (candidata !== undefined && deCandidata !== null) return examinarCandidata(id, candidata, deCandidata);
    return examinarError(errores, id);
  },

  invariantes: [
    {
      nombre: 'el cursor está donde sale de contar el texto leído',
      seCumple: ({ texto, cursor }) => {
        const contado = avanzar(PRINCIPIO, texto.slice(0, cursor.indice));
        return contado.linea === cursor.linea && contado.desplazamiento === cursor.desplazamiento;
      },
    },
    {
      nombre: 'cada ficha guarda el trozo de texto que ocupa',
      seCumple: ({ texto, fichas, errores }) =>
        fichas.every(
          ({ lexema, tramo }) =>
            trozoDe(texto, tramo) === lexema ||
            errores.some((error) => error.tramo.inicio.indice === tramo.inicio.indice),
        ),
    },
    {
      nombre: 'las fichas van en orden y no se pisan',
      seCumple: ({ fichas }) =>
        fichas.every(({ tramo }, i) => (fichas[i - 1]?.tramo.fin.indice ?? 0) <= tramo.inicio.indice),
    },
  ],
};
