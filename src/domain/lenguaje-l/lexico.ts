/**
 * Analizador léxico de L y su motor paso a paso (`ins-lexer-de-l`).
 *
 * Normaliza la entrada a NFC, ignora espacios y comentarios `#`, aplica coincidencia más larga en
 * símbolos y produce errores didácticos con motivo y sugerencia en español corriente.
 */
import type { Motor, PiezaViva } from '../laboratorios/nucleo/motor.ts';
import {
  CONJUNTO_BLANDAS,
  MAPA_RESERVADAS,
  aplanarFicha,
  type Ficha,
  type FichaPlana,
  type TipoDeFicha,
} from './fichas.ts';
import {
  bytesUtf8DeEscalar,
  formatearPosicion,
  type ErrorDeL,
  type Posicion,
  type Tramo,
} from './posicion.ts';

export const ENTERO_MAXIMO = 9_223_372_036_854_775_807n;

export interface ResultadoLexico {
  readonly fuenteNormalizada: string;
  readonly fichas: readonly Ficha[];
  readonly errores: readonly ErrorDeL[];
}

const SIMBOLOS_DOBLES: ReadonlyMap<string, TipoDeFicha> = new Map([
  ['->', 'flecha'],
  ['..', 'punto-punto'],
  ['==', 'igual-igual'],
  ['!=', 'distinto'],
  ['<=', 'menor-igual'],
  ['>=', 'mayor-igual'],
  ['++', 'mas-mas'],
]);

const SIMBOLOS_SIMPLES: ReadonlyMap<string, TipoDeFicha> = new Map([
  ['+', 'mas'],
  ['-', 'menos'],
  ['*', 'estrella'],
  ['/', 'barra'],
  ['%', 'porcentaje'],
  ['<', 'menor'],
  ['>', 'mayor'],
  ['=', 'igual'],
  ['(', 'abre-paren'],
  [')', 'cierra-paren'],
  ['{', 'abre-llave'],
  ['}', 'cierra-llave'],
  [',', 'coma'],
  [':', 'dos-puntos'],
  [';', 'punto-coma'],
  ['.', 'punto'],
]);

const LETRAS_EXTRA = new Set(['Á', 'É', 'Í', 'Ó', 'Ú', 'Ü', 'Ñ', 'á', 'é', 'í', 'ó', 'ú', 'ü', 'ñ']);

function esDigito(ch: string | undefined): boolean {
  return ch !== undefined && ch >= '0' && ch <= '9';
}

function esHex(ch: string | undefined): boolean {
  if (ch === undefined) return false;
  return (ch >= '0' && ch <= '9') || (ch >= 'a' && ch <= 'f') || (ch >= 'A' && ch <= 'F');
}

function esInicioIdentificador(ch: string | undefined): boolean {
  if (ch === undefined) return false;
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_' || LETRAS_EXTRA.has(ch);
}

function esParteIdentificador(ch: string | undefined): boolean {
  return esInicioIdentificador(ch) || esDigito(ch);
}

interface Cursor {
  readonly texto: string;
  indice: number;
  linea: number;
  columna: number;
  desplazamiento: number;
}

function posicionDe(c: Cursor): Posicion {
  return { linea: c.linea, columna: c.columna, desplazamiento: c.desplazamiento };
}

function mirar(c: Cursor, adelanto = 0): string | undefined {
  return c.texto[c.indice + adelanto];
}

function avanzarEscalar(c: Cursor): string | undefined {
  const codigo = c.texto.codePointAt(c.indice);
  if (codigo === undefined) return undefined;
  const paso = codigo > 0xffff ? 2 : 1;
  const ch = c.texto.slice(c.indice, c.indice + paso);
  c.indice += paso;
  c.desplazamiento += bytesUtf8DeEscalar(codigo);
  if (ch === '\n') {
    c.linea += 1;
    c.columna = 1;
  } else {
    c.columna += 1;
  }
  return ch;
}

function saltarEspaciosYComentarios(c: Cursor): void {
  for (;;) {
    const ch = mirar(c);
    if (ch === ' ' || ch === '\t' || ch === '\n') {
      avanzarEscalar(c);
    } else if (ch === '\r') {
      avanzarEscalar(c);
      if (mirar(c) === '\n') {
        // Consume `\r\n` como un único salto de línea sin contar columna extra por `\r`.
        c.columna -= 1;
        avanzarEscalar(c);
      } else {
        c.linea += 1;
        c.columna = 1;
      }
    } else if (ch === '#') {
      while (mirar(c) !== undefined && mirar(c) !== '\n' && mirar(c) !== '\r') {
        avanzarEscalar(c);
      }
    } else {
      return;
    }
  }
}

interface PasoInterno {
  readonly ficha?: Ficha;
  readonly error?: ErrorDeL;
}

function errorLexico(
  codigo: string,
  mensaje: string,
  motivo: string,
  sugerencia: string,
  tramo: Tramo,
): ErrorDeL {
  return { etapa: 'lexico', codigo, mensaje, motivo, sugerencia, tramo };
}

function leerIdentificador(c: Cursor, inicio: Posicion): PasoInterno {
  const desde = c.indice;
  while (esParteIdentificador(mirar(c))) avanzarEscalar(c);
  const lexema = c.texto.slice(desde, c.indice);
  const tramo: Tramo = { inicio, fin: posicionDe(c) };
  const reservada = MAPA_RESERVADAS.get(lexema);
  if (reservada !== undefined) {
    return { ficha: { tipo: reservada, lexema, tramo, regla: 'palabra-reservada' } };
  }
  if (CONJUNTO_BLANDAS.has(lexema)) {
    return {
      ficha: {
        tipo: 'identificador',
        lexema,
        tramo,
        regla: 'palabra-blanda',
        esPalabraBlanda: true,
      },
    };
  }
  return { ficha: { tipo: 'identificador', lexema, tramo, regla: 'identificador' } };
}

function leerNumero(c: Cursor, inicio: Posicion): PasoInterno {
  const desde = c.indice;
  let separadorMal = false;
  let anteriorFueGuion = false;

  while (esDigito(mirar(c)) || mirar(c) === '_') {
    const ch = avanzarEscalar(c);
    if (ch === '_') {
      if (anteriorFueGuion) separadorMal = true;
      anteriorFueGuion = true;
    } else {
      anteriorFueGuion = false;
    }
  }
  if (anteriorFueGuion) separadorMal = true;

  // Un punto solo inicia un real si va seguido de un dígito (así `0..10` y `1._5` quedan intactos).
  const esReal = mirar(c) === '.' && esDigito(mirar(c, 1));
  if (esReal) {
    avanzarEscalar(c); // '.'
    while (esDigito(mirar(c))) avanzarEscalar(c);

    const exp = mirar(c);
    if (exp === 'e' || exp === 'E') {
      avanzarEscalar(c);
      if (mirar(c) === '+' || mirar(c) === '-') avanzarEscalar(c);
      const inicioDigitosExp = c.indice;
      while (esDigito(mirar(c))) avanzarEscalar(c);
      if (c.indice === inicioDigitosExp) {
        const lexema = c.texto.slice(desde, c.indice);
        return {
          error: errorLexico(
            'exponente-incompleto',
            `el real «${lexema}» no tiene dígitos en el exponente`,
            'después de «e» o «E» debe aparecer al menos un dígito decimal',
            'escribe un exponente entero completo, por ejemplo `1.0e-9` o `6.02e23`',
            { inicio, fin: posicionDe(c) },
          ),
        };
      }
    }

    const lexema = c.texto.slice(desde, c.indice);
    const tramo: Tramo = { inicio, fin: posicionDe(c) };
    if (separadorMal) {
      return {
        error: errorLexico(
          'separador-entero-invalido',
          `el número «${lexema}» tiene un guion bajo mal colocado`,
          'el separador `_` solo puede ir entre dos dígitos',
          'coloca cada `_` entre cifras, por ejemplo `1_000.5`',
          tramo,
        ),
      };
    }
    const limpio = lexema.replaceAll('_', '');
    return {
      ficha: { tipo: 'real', lexema, tramo, regla: 'real', valorReal: Number(limpio) },
    };
  }

  const lexema = c.texto.slice(desde, c.indice);
  const tramo: Tramo = { inicio, fin: posicionDe(c) };
  if (separadorMal) {
    return {
      error: errorLexico(
        'separador-entero-invalido',
        `el entero «${lexema}» tiene un guion bajo mal colocado`,
        'el separador `_` solo puede ir entre dos dígitos, nunca al final ni repetido',
        'quita los guiones sobrantes o escríbelos entre dígitos, como `1_000_000`',
        tramo,
      ),
    };
  }
  if (lexema.length > 1 && lexema.startsWith('0')) {
    return {
      error: errorLexico(
        'cero-a-la-izquierda',
        `el entero «${lexema}» no puede empezar por cero`,
        'en L los enteros distintos de cero empiezan por un dígito del 1 al 9',
        `escribe \`${lexema.replace(/^0+/u, '') || '0'}\` sin ceros a la izquierda`,
        tramo,
      ),
    };
  }
  const valor = BigInt(lexema.replaceAll('_', ''));
  if (valor > ENTERO_MAXIMO) {
    return {
      error: errorLexico(
        'entero-fuera-de-rango',
        `el entero ${lexema} no cabe en 64 bits con signo`,
        'el mayor literal entero permitido en L es 9223372036854775807',
        'reduce el valor, usa un `Num` con punto decimal, o escribe `-9223372036854775807 - 1` para el mínimo',
        tramo,
      ),
    };
  }
  return { ficha: { tipo: 'entero', lexema, tramo, regla: 'entero', valorEntero: valor } };
}

function leerEscapeUnicode(
  c: Cursor,
  inicioEscape: Posicion,
): { readonly valor?: string; readonly error?: ErrorDeL } {
  if (mirar(c) !== '{') {
    return {
      error: errorLexico(
        'unicode-invalido',
        'al escape `\\u` le faltan las llaves `{...}`',
        'en L los escapes Unicode llevan de 1 a 6 cifras hexadecimales entre llaves',
        'escribe `\\u{E1}` o `\\u{1F600}`',
        { inicio: inicioEscape, fin: posicionDe(c) },
      ),
    };
  }
  avanzarEscalar(c); // '{'
  const desdeHex = c.indice;
  while (esHex(mirar(c))) avanzarEscalar(c);
  const hex = c.texto.slice(desdeHex, c.indice);
  if (mirar(c) !== '}') {
    return {
      error: errorLexico(
        'unicode-invalido',
        'falta cerrar `}` en el escape Unicode',
        'el código Unicode solo admite cifras hexadecimales hasta `}`',
        'cierra el escape con `}`, por ejemplo `\\u{E1}`',
        { inicio: inicioEscape, fin: posicionDe(c) },
      ),
    };
  }
  avanzarEscalar(c); // '}'
  const tramo: Tramo = { inicio: inicioEscape, fin: posicionDe(c) };
  if (hex.length < 1 || hex.length > 6) {
    return {
      error: errorLexico(
        'unicode-invalido',
        `el escape \`\\u{${hex}}\` debe tener entre 1 y 6 cifras hexadecimales`,
        'un escalar Unicode va de 0 a 10FFFF',
        'escribe entre 1 y 6 dígitos hexadecimales, por ejemplo `\\u{41}`',
        tramo,
      ),
    };
  }
  const codigo = Number.parseInt(hex, 16);
  if (codigo > 0x10ffff || (codigo >= 0xd800 && codigo <= 0xdfff)) {
    return {
      error: errorLexico(
        'unicode-invalido',
        `\\u{${hex}} no es un escalar Unicode válido`,
        'los valores mayores que 10FFFF y los sustitutos D800..DFFF no existen como caracteres Unicode',
        'usa un código entre 0 y 10FFFF fuera del rango D800..DFFF',
        tramo,
      ),
    };
  }
  return { valor: String.fromCodePoint(codigo) };
}

function leerTexto(c: Cursor, inicio: Posicion): PasoInterno {
  const desde = c.indice;
  avanzarEscalar(c); // '"'
  let valor = '';
  let primerError: ErrorDeL | undefined;

  for (;;) {
    const ch = mirar(c);
    if (ch === undefined || ch === '\n' || ch === '\r') {
      return {
        error:
          primerError ??
          errorLexico(
            'texto-sin-cerrar',
            'el texto termina sin comillas de cierre',
            'en L un literal de texto debe abrirse y cerrarse en la misma línea',
            'añade `"` al final del texto o usa `\\n` para incluir un salto de línea',
            { inicio, fin: posicionDe(c) },
          ),
      };
    }
    if (ch === '"') {
      avanzarEscalar(c);
      if (primerError !== undefined) return { error: primerError };
      const lexema = c.texto.slice(desde, c.indice);
      return {
        ficha: {
          tipo: 'texto',
          lexema,
          tramo: { inicio, fin: posicionDe(c) },
          regla: 'texto',
          valorTexto: valor,
        },
      };
    }
    if (ch === '\\') {
      const inicioEscape = posicionDe(c);
      avanzarEscalar(c);
      const siguiente = avanzarEscalar(c);
      if (siguiente === undefined || siguiente === '\n' || siguiente === '\r') {
        return {
          error: errorLexico(
            'texto-sin-cerrar',
            'el texto se corta justo después de la barra invertida',
            'un literal de texto debe cerrarse con `"` en la misma línea',
            'completa el escape y cierra con `"`',
            { inicio, fin: posicionDe(c) },
          ),
        };
      }
      if (siguiente === '"') valor += '"';
      else if (siguiente === '\\') valor += '\\';
      else if (siguiente === 'n') valor += '\n';
      else if (siguiente === 't') valor += '\t';
      else if (siguiente === 'u') {
        const res = leerEscapeUnicode(c, inicioEscape);
        if (res.error !== undefined) primerError ??= res.error;
        else if (res.valor !== undefined) valor += res.valor;
      } else {
        primerError ??= errorLexico(
          'escape-invalido',
          `el escape \`\\${siguiente}\` no existe en L`,
          'los escapes admitidos son `\\"`, `\\\\`, `\\n`, `\\t` y `\\u{...}`',
          'sustituye el escape por uno de los permitidos o duplica la barra `\\\\`',
          { inicio: inicioEscape, fin: posicionDe(c) },
        );
      }
    } else {
      const escalar = avanzarEscalar(c);
      if (escalar !== undefined) valor += escalar;
    }
  }
}

function leerSimboloOError(c: Cursor, inicio: Posicion): PasoInterno {
  const primero = mirar(c);
  const segundo = mirar(c, 1);
  if (primero !== undefined && segundo !== undefined) {
    const par = `${primero}${segundo}`;
    const tipoDoble = SIMBOLOS_DOBLES.get(par);
    if (tipoDoble !== undefined) {
      avanzarEscalar(c);
      avanzarEscalar(c);
      return {
        ficha: {
          tipo: tipoDoble,
          lexema: par,
          tramo: { inicio, fin: posicionDe(c) },
          regla: 'simbolo-doble',
        },
      };
    }
    if (par === '&&') {
      avanzarEscalar(c);
      avanzarEscalar(c);
      return {
        error: errorLexico(
          'caracter-no-admitido',
          'el símbolo `&&` no forma parte de L',
          'la conjunción lógica en L se escribe como palabra',
          'escribe `y` en lugar de `&&`',
          { inicio, fin: posicionDe(c) },
        ),
      };
    }
    if (par === '||') {
      avanzarEscalar(c);
      avanzarEscalar(c);
      return {
        error: errorLexico(
          'caracter-no-admitido',
          'el símbolo `||` no forma parte de L',
          'la disyunción lógica en L se escribe como palabra',
          'escribe `o` en lugar de `||`',
          { inicio, fin: posicionDe(c) },
        ),
      };
    }
  }

  const ch = avanzarEscalar(c) ?? '';
  const tipoSimple = SIMBOLOS_SIMPLES.get(ch);
  if (tipoSimple !== undefined) {
    return {
      ficha: {
        tipo: tipoSimple,
        lexema: ch,
        tramo: { inicio, fin: posicionDe(c) },
        regla: 'simbolo',
      },
    };
  }

  const tramo: Tramo = { inicio, fin: posicionDe(c) };
  if (ch === '!') {
    return {
      error: errorLexico(
        'caracter-no-admitido',
        'el carácter `!` suelto no existe en L',
        'solo se usa en `!=`; la negación lógica es una palabra reservada',
        'escribe `no` para negar o `!=` para comprobar desigualdad',
        tramo,
      ),
    };
  }
  if (ch === "'") {
    return {
      error: errorLexico(
        'caracter-no-admitido',
        "en L no hay comillas simples `'`",
        'todos los textos se escriben entre comillas dobles',
        'usa comillas dobles `"..."`',
        tramo,
      ),
    };
  }
  return {
    error: errorLexico(
      'caracter-no-admitido',
      `el carácter «${ch}» no pertenece al léxico de L`,
      'no coincide con ninguna letra, dígito, texto ni operador del lenguaje',
      'elimina ese carácter o cámbialo por un símbolo válido de L',
      tramo,
    ),
  };
}

function leerSiguientePaso(c: Cursor): PasoInterno {
  saltarEspaciosYComentarios(c);
  const inicio = posicionDe(c);
  const ch = mirar(c);
  if (ch === undefined) {
    return { ficha: { tipo: 'fin', lexema: '', tramo: { inicio, fin: inicio }, regla: 'fin' } };
  }
  if (esInicioIdentificador(ch)) return leerIdentificador(c, inicio);
  if (esDigito(ch)) return leerNumero(c, inicio);
  if (ch === '"') return leerTexto(c, inicio);
  return leerSimboloOError(c, inicio);
}

/** Convierte una fuente de L en su lista de fichas (terminada en `fin`) y los errores hallados. */
export function tokenizar(fuente: string): ResultadoLexico {
  const fuenteNormalizada = fuente.normalize('NFC');
  const cursor: Cursor = { texto: fuenteNormalizada, indice: 0, linea: 1, columna: 1, desplazamiento: 0 };
  const fichas: Ficha[] = [];
  const errores: ErrorDeL[] = [];

  for (;;) {
    const paso = leerSiguientePaso(cursor);
    if (paso.error !== undefined) {
      errores.push(paso.error);
      continue;
    }
    if (paso.ficha !== undefined) {
      fichas.push(paso.ficha);
      if (paso.ficha.tipo === 'fin') break;
    }
  }
  return { fuenteNormalizada, fichas, errores };
}

/* -------------------------------------------------------------------------- */
/* Motor paso a paso (`ins-lexer-de-l`)                                       */
/* -------------------------------------------------------------------------- */

export interface ConfiguracionLexica {
  readonly fuente: string;
}

export interface EstadoLexico {
  readonly fuenteNormalizada: string;
  readonly indice: number;
  readonly posicion: Posicion;
  readonly fichas: readonly FichaPlana[];
  readonly errores: readonly ErrorDeL[];
  readonly terminado: boolean;
}

export type AccionLexica = 'avanzar';

export type SucesoLexico =
  | { readonly tipo: 'ficha'; readonly ficha: FichaPlana }
  | { readonly tipo: 'error'; readonly error: ErrorDeL }
  | { readonly tipo: 'sin-efecto'; readonly motivo: string };

export const motorLexico: Motor<ConfiguracionLexica, EstadoLexico, AccionLexica, SucesoLexico> = {
  id: 'ins-lexer-de-l',

  iniciar: ({ fuente }) => ({
    fuenteNormalizada: fuente.normalize('NFC'),
    indice: 0,
    posicion: { linea: 1, columna: 1, desplazamiento: 0 },
    fichas: [],
    errores: [],
    terminado: false,
  }),

  reducir: (estado, _accion) => {
    if (estado.terminado) {
      return {
        estado,
        sucesos: [{ tipo: 'sin-efecto', motivo: 'El analizador léxico ya llegó al final del texto.' }],
      };
    }
    const cursor: Cursor = {
      texto: estado.fuenteNormalizada,
      indice: estado.indice,
      linea: estado.posicion.linea,
      columna: estado.posicion.columna,
      desplazamiento: estado.posicion.desplazamiento,
    };
    const paso = leerSiguientePaso(cursor);
    const nuevaPos = posicionDe(cursor);
    if (paso.error !== undefined) {
      return {
        estado: {
          ...estado,
          indice: cursor.indice,
          posicion: nuevaPos,
          errores: [...estado.errores, paso.error],
        },
        sucesos: [{ tipo: 'error', error: paso.error }],
      };
    }
    const ficha = paso.ficha;
    if (ficha === undefined) return { estado, sucesos: [] };
    const plana = aplanarFicha(ficha);
    return {
      estado: {
        ...estado,
        indice: cursor.indice,
        posicion: nuevaPos,
        fichas: [...estado.fichas, plana],
        terminado: ficha.tipo === 'fin',
      },
      sucesos: [{ tipo: 'ficha', ficha: plana }],
    };
  },

  siguiente: (estado) => (estado.terminado ? null : 'avanzar'),

  momento: (estado) => estado.fichas.length + estado.errores.length,

  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'ficha': {
        const { ficha } = suceso;
        if (ficha.tipo === 'fin') {
          return { texto: `Fin del texto en ${formatearPosicion(ficha.tramo.inicio)}.` };
        }
        return {
          texto: `Ficha ${ficha.tipo} «${ficha.lexema}» (${ficha.regla}) en ${formatearPosicion(ficha.tramo.inicio)}.`,
        };
      }
      case 'error':
        return {
          texto: `Error léxico en ${formatearPosicion(suceso.error.tramo.inicio)}: ${suceso.error.mensaje}.`,
        };
      case 'sin-efecto':
        return { texto: suceso.motivo };
    }
  },

  piezas: (estado) => [
    'cursor',
    ...estado.fichas.map((_, i) => `ficha-${i}`),
    ...estado.errores.map((_, i) => `error-${i}`),
  ],

  examinar: (estado, id): PiezaViva | null => {
    if (id === 'cursor') {
      return {
        id,
        padre: null,
        nombre: 'Cursor léxico',
        valor: `${estado.posicion.linea}:${estado.posicion.columna} (byte ${estado.posicion.desplazamiento})`,
        explicacion: estado.terminado
          ? 'Ha recorrido toda la fuente normalizada.'
          : 'Apunta al siguiente carácter sin clasificar.',
        partes: [],
        relaciones: [],
      };
    }
    if (id.startsWith('ficha-')) {
      const idx = Number.parseInt(id.slice('ficha-'.length), 10);
      const ficha = estado.fichas[idx];
      if (ficha === undefined) return null;
      return {
        id,
        padre: null,
        nombre: `Ficha ${idx}: ${ficha.tipo}`,
        valor: ficha.lexema || '(fin)',
        explicacion: `Reconocida por la regla «${ficha.regla}» en ${formatearPosicion(ficha.tramo.inicio)}.`,
        partes: [],
        relaciones: [],
      };
    }
    if (id.startsWith('error-')) {
      const idx = Number.parseInt(id.slice('error-'.length), 10);
      const error = estado.errores[idx];
      if (error === undefined) return null;
      return {
        id,
        padre: null,
        nombre: `Error léxico ${idx}`,
        valor: error.codigo,
        explicacion: `${error.mensaje}. ${error.sugerencia}.`,
        partes: [],
        relaciones: [],
      };
    }
    return null;
  },

  invariantes: [
    {
      nombre: 'el cursor nunca retrocede ni supera la longitud del texto',
      seCumple: (e) => e.indice >= 0 && e.indice <= e.fuenteNormalizada.length,
    },
    {
      nombre: 'las fichas tienen desplazamientos crecientes',
      seCumple: (e) =>
        e.fichas.every((f, i) => {
          const anterior = e.fichas[i - 1];
          return anterior === undefined || f.tramo.inicio.desplazamiento >= anterior.tramo.fin.desplazamiento;
        }),
    },
    {
      nombre: 'un recorrido terminado cierra siempre con la ficha fin',
      seCumple: (e) => !e.terminado || e.fichas[e.fichas.length - 1]?.tipo === 'fin',
    },
  ],
};
