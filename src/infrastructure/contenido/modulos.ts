/**
 * Carga un archivo de datos del libro y comprueba que exporta lo que dice ser.
 *
 * Cada fallo se convierte en un defecto con el archivo, la línea si se puede saber, qué pasa y cómo se
 * arregla, en lugar de un error que pare todo: un término mal escrito no debe impedir ver los demás.
 */
import { readFile, stat } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { crearLocalizador } from './localizador.ts';
import type { z } from 'zod';

/** Algo que no se sostiene en un archivo del libro. */
export interface Defecto {
  /** Ruta desde la raíz del proyecto. */
  readonly archivo: string;
  readonly linea: number | null;
  readonly que: string;
  readonly arreglo: string;
}

export type Carga<T> =
  | {
      readonly valor: T;
      readonly fuente: string;
      readonly defectos?: undefined;
      readonly rescatado?: undefined;
    }
  | {
      readonly valor?: undefined;
      readonly defectos: readonly Defecto[];
      /**
       * Sin `export default`, la única exportación con nombre que cumple el esquema, si la hay. El defecto
       * se dice igual; quien carga decide si la usa para no culpar a otros de lo que falta aquí.
       */
      readonly rescatado?: { readonly valor: T; readonly fuente: string; readonly exportacion: string };
    };

type Problema = z.core.$ZodIssue;

const CAMPOS_ANTIGUOS: Readonly<Record<string, string>> = {
  slug: 'Quítalo: el id del capítulo ya es su dirección',
};

const QUE_ES: Readonly<Record<string, string>> = {
  string: 'un texto',
  number: 'un número',
  boolean: 'un sí o un no',
  array: 'una lista',
  tuple: 'una lista',
  object: 'un objeto',
  record: 'un objeto',
  null: 'null',
};

/** `['capitulos', 3, 'hitos', 0]` → `capitulos[3].hitos[0]`. */
export function rutaDe(ruta: readonly PropertyKey[]): string {
  return ruta
    .map((paso, indice) =>
      typeof paso === 'number' ? `[${String(paso)}]` : `${indice === 0 ? '' : '.'}${String(paso)}`,
    )
    .join('');
}

/** Un valor tal y como se escribiría en el archivo, entre comillas españolas. */
function mostrar(valor: unknown): string {
  return `«${typeof valor === 'object' && valor !== null ? JSON.stringify(valor) : String(valor)}»`;
}

/** Los valores admitidos, sin pasar de ocho. */
function admitidos(valores: readonly unknown[]): string {
  const todos = valores.map(String);
  return todos.length > 8 ? `${todos.slice(0, 8).join(', ')}…` : todos.join(', ');
}

const COMPARALO = 'Compáralo con su tipo en src/domain';

/**
 * Lo que dice el problema, con palabras de quien escribe el libro: qué pasa, cómo se arregla y, si el
 * problema es un campo de más, su nombre, para buscar su línea. Nunca deja pasar el texto en inglés de
 * la biblioteca de validación.
 */
function describir(problema: Problema): readonly (readonly [string, string, string | null])[] {
  const donde = rutaDe(problema.path);
  const campo = donde === '' ? 'El valor exportado' : `«${donde}»`;
  const falta = problema.input === undefined;
  switch (problema.code) {
    case 'unrecognized_keys':
      return problema.keys.map((clave) => {
        const completo = donde === '' ? clave : `${donde}.${clave}`;
        const antiguo = CAMPOS_ANTIGUOS[clave];
        return antiguo === undefined
          ? [`Sobra el campo «${completo}»`, 'Quítalo o corrige su nombre', clave]
          : [`El campo «${completo}» ya no existe`, antiguo, clave];
      });
    case 'invalid_type': {
      const esperado = QUE_ES[problema.expected] ?? problema.expected;
      const ultimo = problema.path.at(-1);
      if (falta && typeof ultimo === 'number') {
        const minimo = ultimo + 1;
        const lista = rutaDe(problema.path.slice(0, -1));
        return [
          [
            `La lista «${lista}» necesita al menos ${String(minimo)} ${minimo === 1 ? 'elemento' : 'elementos'}`,
            'Complétala',
            null,
          ],
        ];
      }
      return falta
        ? [[`Falta ${campo}`, `Añádelo: tiene que ser ${esperado}`, null]]
        : [[`${campo} debería ser ${esperado}`, `Cámbialo por ${esperado}`, null]];
    }
    case 'invalid_value':
      if (falta) return [[`Falta ${campo}`, `Usa uno de estos valores: ${admitidos(problema.values)}`, null]];
      return [
        [
          `${campo} no admite ${mostrar(problema.input)}`,
          `Usa uno de estos valores: ${admitidos(problema.values)}`,
          null,
        ],
      ];
    case 'invalid_union': {
      if (falta) return [[`Falta ${campo}`, 'Añádelo', null]];
      // Cuando el valor tiene varias clases, la biblioteca dice cuáles valen y en qué campo se elige.
      const opciones: unknown = Reflect.get(problema, 'options');
      const discriminante: unknown = Reflect.get(problema, 'discriminator');
      if (Array.isArray(opciones) && typeof discriminante === 'string') {
        const elegido: unknown =
          typeof problema.input === 'object' && problema.input !== null
            ? Reflect.get(problema.input, discriminante)
            : problema.input;
        const arreglo = `Usa uno de estos valores: ${admitidos(opciones)}`;
        return [
          [
            elegido === undefined ? `Falta ${campo}` : `${campo} no admite ${mostrar(elegido)}`,
            arreglo,
            null,
          ],
        ];
      }
      return [[`${campo} no tiene ninguna de las formas admitidas`, COMPARALO, null]];
    }
    case 'invalid_format': {
      const patron = 'pattern' in problema && typeof problema.pattern === 'string' ? problema.pattern : '';
      const prefijo = /^\^([a-z]+-)/u.exec(patron)?.[1];
      const arreglo =
        prefijo !== undefined
          ? `Empieza por «${prefijo}»`
          : patron.includes('\\/')
            ? 'Escríbelo como capitulo/nombre'
            : COMPARALO;
      return [[`${campo} no tiene la forma de su clase de identificador`, arreglo, null]];
    }
    case 'custom':
      return [[`${campo} ${problema.message}`, 'Corrige su valor', null]];
    case 'too_small':
    case 'too_big':
    case 'not_multiple_of':
    case 'invalid_key':
    case 'invalid_element':
      return [[`${campo} no es válido`, COMPARALO, null]];
  }
}

/** La primera línea de lo que dice un error, se haya lanzado lo que se haya lanzado. */
export function motivoDe(error: unknown): string {
  return (error instanceof Error ? error.message : String(error)).replace(/\n[\s\S]*$/u, '');
}

/** Importa `ruta` y valida su `export default`. Cada problema lleva la línea en la que está escrito. */
export async function cargar<T>(ruta: string, archivo: string, esquema: z.ZodType<T>): Promise<Carga<T>> {
  let modulo: unknown;
  let fuente: string;
  try {
    const { mtimeNs } = await stat(ruta, { bigint: true });
    fuente = await readFile(ruta, 'utf8');
    // La marca de tiempo hace que, en desarrollo, un archivo cambiado se vuelva a evaluar. Va sin
    // decimales: con un punto en la consulta, Vite tomaría lo que sigue por la extensión del archivo.
    modulo = await import(`${pathToFileURL(ruta).href}?v=${mtimeNs.toString()}`);
  } catch (error) {
    return {
      defectos: [
        {
          archivo,
          linea: null,
          que: `No se puede cargar: ${motivoDe(error)}`,
          arreglo: 'Corrige el error que indica',
        },
      ],
    };
  }
  const exportado: unknown =
    typeof modulo === 'object' && modulo !== null ? Reflect.get(modulo, 'default') : undefined;
  if (exportado === undefined) {
    const validas = Object.entries(typeof modulo === 'object' && modulo !== null ? modulo : {}).flatMap(
      ([exportacion, valor]: readonly [string, unknown]) => {
        const leido = esquema.safeParse(valor);
        return leido.success ? [{ valor: leido.data, fuente, exportacion }] : [];
      },
    );
    const [unica, ...otras] = validas;
    const rescatado = otras.length === 0 ? unica : undefined;
    const final = rescatado === undefined ? '…' : `${rescatado.exportacion};`;
    return {
      defectos: [
        {
          archivo,
          linea: null,
          que: 'No exporta nada por defecto',
          arreglo: `Acaba el archivo con «export default ${final}»`,
        },
      ],
      ...(rescatado === undefined ? {} : { rescatado }),
    };
  }
  // Sin reportInput, la biblioteca no dice qué valor falló y no se distingue un campo vacío de uno mal escrito.
  const resultado = esquema.safeParse(exportado, { reportInput: true });
  if (resultado.success) return { valor: resultado.data, fuente };
  const localizar = crearLocalizador(fuente);
  return {
    defectos: resultado.error.issues.flatMap((problema) =>
      describir(problema).map(([que, arreglo, clave]) => ({
        archivo,
        linea: localizar(clave === null ? problema.path : [...problema.path, clave]),
        que,
        arreglo,
      })),
    ),
  };
}
