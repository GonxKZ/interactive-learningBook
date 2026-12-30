import type { Cita, IdPieza } from '../../compartido/identificadores.ts';
import type { Motor, Narracion, PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { EN_C, permisoEnC } from '../ins-tipo-efectivo/tipos.ts';
import { compilar, decidir } from './reglas.ts';
import type { Decision, Programa } from './reglas.ts';

export type Linea = 0 | 1 | 2 | 3 | 4;

export interface Estado {
  readonly programa: Programa;
  /** Sentencias traducidas. En la 4 el programa ya se ha ejecutado con los dos punteros iguales. */
  readonly linea: Linea;
  /** Lo que el compilador puede asegurar que vale `*a`; `null` si no puede asegurar nada. */
  readonly sabe: 1 | null;
  readonly decision: Decision | null;
  readonly lee: boolean | null;
  readonly devuelve: 0 | 1 | null;
  /** Lo que queda de verdad en la memoria. */
  readonly x: 0 | 5;
}

/** Lo único que hace el lector es avanzar. El programa se cambia antes de empezar, en los ajustes. */
export interface Accion {
  readonly clase: 'avanzar';
}

export type Suceso =
  | { readonly clase: 'anota'; readonly recuerda: boolean }
  | { readonly clase: 'decide'; readonly decision: Decision; readonly programa: Programa }
  | { readonly clase: 'lectura'; readonly lee: boolean }
  | { readonly clase: 'ejecuta'; readonly devuelve: 0 | 1; readonly x: 0 | 5 }
  | { readonly clase: 'nada-mas' };

export const CITA_REGLA: Cita = {
  recurso: '04-especificacion-2024-wg14-c23-n3220',
  lugar: '§6.5.1, párr. 7',
};
export const CITA_GCC: Cita = {
  recurso: '04-especificacion-2025-gcc-optimize-strict-aliasing',
  lugar: '-fstrict-aliasing',
};

/** Dónde explica GCC el atributo `may_alias`. */
const CITA_ATRIBUTO: Cita = { recurso: '04-especificacion-2025-gcc-type-attrs', lugar: 'may_alias' };

const iniciar = (programa: Programa): Estado => ({
  programa,
  linea: 0,
  sabe: null,
  decision: null,
  lee: null,
  devuelve: null,
  x: 5,
});

/** La segunda sentencia, tal como se escribe en C. */
export function segundaSentencia({ tipo, forma }: Programa): string {
  return forma === 'copiar' ? 'memcpy(b, &cero, sizeof cero);' : `*b = (${EN_C[tipo]}){0};`;
}

function avanzar(estado: Estado): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  const { programa, linea } = estado;
  switch (linea) {
    case 0: {
      const recuerda = programa.opcion !== 'sin-optimizar';
      return {
        estado: { ...estado, linea: 1, sabe: recuerda ? 1 : null },
        sucesos: [{ clase: 'anota', recuerda }],
      };
    }
    case 1: {
      const decision = decidir(programa);
      return {
        estado: { ...estado, linea: 2, decision, sabe: decision === 'no-pueden-coincidir' ? 1 : null },
        sucesos: [{ clase: 'decide', decision, programa }],
      };
    }
    case 2: {
      const lee = estado.sabe === null;
      return { estado: { ...estado, linea: 3, lee }, sucesos: [{ clase: 'lectura', lee }] };
    }
    case 3: {
      const { devuelve } = compilar(programa);
      return {
        estado: { ...estado, linea: 4, devuelve, x: 0 },
        sucesos: [{ clase: 'ejecuta', devuelve, x: 0 }],
      };
    }
    case 4:
      return { estado, sucesos: [{ clase: 'nada-mas' }] };
  }
}

function describir({ linea, programa }: Estado): string {
  switch (linea) {
    case 0:
      return 'Traduce `*a = 1;`';
    case 1:
      return `Traduce \`${segundaSentencia(programa)}\``;
    case 2:
      return 'Traduce `return *a;`';
    case 3:
      return 'Ejecuta la función con los dos punteros iguales';
    case 4:
      return 'No queda nada por traducir';
  }
}

/** La norma no conoce `may_alias`. Que ese tipo pueda llegar a un `int` lo prometen los compiladores. */
const esExtension = ({ tipo }: Programa): boolean => permisoEnC('int', tipo).motivo === 'extension';

/** Qué pasa si la segunda escritura cae en el mismo sitio que la primera. */
function siCaeEnUnInt(programa: Programa): string {
  if (programa.forma === 'copiar') return 'Puede caer en un `int` sin que los tipos lo impidan.';
  if (esExtension(programa))
    return 'Con `may_alias` puede caer en un `int`. Es una extensión de GCC y Clang, y la norma no la conoce.';
  if (permisoEnC('int', programa.tipo).permitido) return 'Puede caer en un `int` sin romper ninguna regla.';
  const indefinido = `Si cae en un \`int\`, el programa tiene comportamiento indefinido, porque llega a él con \`${EN_C[programa.tipo]}\`.`;
  return programa.opcion === 'o2-sin-regla'
    ? `${indefinido} Con esta opción, el compilador promete no aprovecharlo.`
    : indefinido;
}

function narrarDecision(decision: Decision, programa: Programa): string {
  const tipo = `\`${EN_C[programa.tipo]}\``;
  switch (decision) {
    case 'no-recuerda':
      return 'Sin optimizar, cada sentencia se traduce por su cuenta. No hay nada que olvidar.';
    case 'copia-bytes':
      return '`memcpy` escribe bytes, y los bytes de cualquier objeto se pueden escribir. Quizá haya caído en `*a`, así que deja de fiarse del 1.';
    case 'sin-regla':
      return 'Con `-fno-strict-aliasing` no puede usar los tipos para descartar nada. `b` podría apuntar al mismo sitio que `a`, así que deja de fiarse del 1.';
    case 'pueden-coincidir':
      if (esExtension(programa))
        return `${tipo} lleva \`may_alias\`, una extensión de GCC y Clang que lo trata como a un tipo carácter. Los dos punteros podrían coincidir, así que deja de fiarse del 1.`;
      return `La norma deja llegar a un \`int\` con ${tipo}. Los dos punteros podrían coincidir, así que deja de fiarse del 1.`;
    case 'no-pueden-coincidir':
      return `La norma no deja llegar a un \`int\` con ${tipo}. Si el programa es correcto, esta escritura ha caído en otro sitio, y \`*a\` sigue valiendo 1.`;
  }
}

function narrar(suceso: Suceso): Narracion {
  switch (suceso.clase) {
    case 'anota':
      return {
        texto: suceso.recuerda
          ? 'Escribe la instrucción que guarda un 1 y se apunta que `*a` vale 1.'
          : 'Escribe la instrucción que guarda un 1 y pasa a la siguiente sin apuntarse nada.',
        categoria: 'implementacion',
      };
    case 'decide':
      return { texto: narrarDecision(suceso.decision, suceso.programa), categoria: 'implementacion' };
    case 'lectura':
      return {
        texto: suceso.lee
          ? 'No sabe cuánto vale `*a`, así que escribe una instrucción que lo lee de la memoria.'
          : 'Ya sabe que `*a` vale 1. En lugar de leer la memoria, escribe una instrucción que pone un 1 en el resultado.',
        categoria: 'implementacion',
      };
    case 'ejecuta':
      return {
        texto: `Se ejecuta con los dos punteros en la misma dirección. En la memoria queda un ${String(suceso.x)} y \`f\` devuelve ${String(suceso.devuelve)}.`,
        categoria: 'observacion',
      };
    case 'nada-mas':
      return {
        texto: 'La función ya está traducida y ejecutada. Para probar otro programa, cambia sus ajustes.',
      };
  }
}

const pieza = (datos: Omit<PiezaViva, 'padre' | 'partes' | 'categoria'>): PiezaViva => ({
  padre: null,
  partes: [],
  categoria: 'implementacion',
  ...datos,
});

function piezas({ linea, lee }: Estado): readonly IdPieza[] {
  return [
    'x',
    'primera',
    'segunda',
    ...(linea >= 1 ? ['nota'] : []),
    ...(lee === true ? ['lectura'] : []),
    ...(lee === false ? ['constante'] : []),
    ...(linea === 4 ? ['resultado'] : []),
  ];
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (!piezas(estado).includes(id)) return null;
  const { programa, sabe, devuelve, x } = estado;
  const implementacion = 'implementacion' as const;
  switch (id) {
    case 'x':
      return pieza({
        id,
        nombre: '`x`, el sitio al que llegan los dos punteros',
        valor: String(x),
        explicacion:
          'El compilador no sabe que los dos punteros coinciden cuando traduce `f`. Se verá al ejecutar.',
        relaciones: [],
      });
    case 'primera':
      return pieza({
        id,
        nombre: '`*a = 1;`',
        valor: 'escribe 1',
        explicacion: 'La primera escritura. Está siempre en el código generado, en todas las versiones.',
        relaciones: [
          { tipo: 'apunta', hacia: 'x', explicacion: 'Escribe en él.', categoria: implementacion },
        ],
      });
    case 'segunda':
      return pieza({
        id,
        nombre: `\`${segundaSentencia(programa)}\``,
        valor: 'escribe 0',
        explicacion: siCaeEnUnInt(programa),
        cita: programa.forma === 'asignar' && esExtension(programa) ? CITA_ATRIBUTO : CITA_REGLA,
        relaciones: [
          { tipo: 'apunta', hacia: 'x', explicacion: 'Escribe en él.', categoria: implementacion },
          ...(estado.decision !== null && !['no-pueden-coincidir', 'no-recuerda'].includes(estado.decision)
            ? [
                {
                  tipo: 'invalida',
                  hacia: 'nota',
                  explicacion: 'Después de ella, la nota ya no es de fiar.',
                  categoria: implementacion,
                } as const,
              ]
            : []),
        ],
      });
    case 'nota':
      return pieza({
        id,
        nombre: 'Lo que el compilador se ha apuntado',
        valor: sabe === null ? 'nada' : '`*a` vale 1',
        explicacion:
          programa.opcion === 'sin-optimizar'
            ? 'Sin optimizar no se apunta nada. Quien necesite `*a` tendrá que leerlo.'
            : sabe === null
              ? 'No puede asegurar cuánto vale `*a`. Quien lo necesite tendrá que leerlo.'
              : 'Mientras la nota siga en pie, nadie tiene que leer `*a` de la memoria.',
        relaciones: [
          { tipo: 'describe', hacia: 'x', explicacion: 'Dice cuánto vale.', categoria: implementacion },
        ],
      });
    case 'lectura':
      return pieza({
        id,
        nombre: 'La instrucción que lee',
        valor: 'lee la memoria',
        explicacion: 'Trae el valor de la memoria, así que ve lo que haya dejado la segunda escritura.',
        relaciones: [
          { tipo: 'necesita', hacia: 'x', explicacion: 'Lee lo que haya en él.', categoria: implementacion },
        ],
      });
    case 'constante':
      return pieza({
        id,
        nombre: 'La constante',
        valor: 'pone un 1',
        explicacion: 'Sale de la nota del compilador. La memoria no interviene.',
        relaciones: [
          { tipo: 'necesita', hacia: 'nota', explicacion: 'Se fía de ella.', categoria: implementacion },
        ],
      });
    default:
      return pieza({
        id,
        nombre: 'Lo que devuelve `f`',
        valor: String(devuelve),
        explicacion:
          devuelve === x
            ? 'Coincide con lo que hay en la memoria.'
            : 'No coincide con lo que hay en la memoria, porque nadie la ha leído.',
        cita: CITA_GCC,
        relaciones: [],
      });
  }
}

export const motor: Motor<Programa, Estado, Accion, Suceso> = {
  id: 'ins-el-compilador-supone',
  iniciar,
  reducir: avanzar,
  siguiente: ({ linea }) => (linea === 4 ? null : { clase: 'avanzar' }),
  describir: (_, estado) => describir(estado),
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'Solo se ahorra la lectura quien sabe cuánto vale lo que iba a leer',
      seCumple: ({ lee, sabe }) => lee !== false || sabe === 1,
    },
    {
      nombre: 'Si lee la memoria, devuelve lo que hay en ella',
      seCumple: ({ lee, devuelve, x }) => lee !== true || devuelve === null || devuelve === x,
    },
  ],
};
