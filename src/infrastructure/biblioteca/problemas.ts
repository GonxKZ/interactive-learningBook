/**
 * Validar un dato con su esquema y, si no encaja, decir dónde y por qué en español: la ruta exacta del
 * dato, con el identificador de cada elemento de una lista para encontrarlo sin contar posiciones.
 *
 *   CATALOGO_MAESTRO.json › items[17] («turing-1936-computable-numbers») › sha256: falta este campo.
 */
import type { z } from 'zod';

export type Validacion<T> =
  { readonly ok: true; readonly valor: T } | { readonly ok: false; readonly problemas: readonly string[] };

const ESPERADOS: Readonly<Record<string, string>> = {
  string: 'texto',
  number: 'un número',
  int: 'un número entero',
  boolean: 'true o false',
  array: 'una lista',
  tuple: 'una lista',
  object: 'un objeto',
  record: 'un objeto',
  null: 'null',
};

const MAXIMO_DE_UNA_CITA = 60;

function citar(texto: string): string {
  return texto.length > MAXIMO_DE_UNA_CITA ? `${texto.slice(0, MAXIMO_DE_UNA_CITA)}…` : texto;
}

function describir(valor: unknown): string {
  if (valor === undefined) return 'nada';
  if (valor === null) return 'null';
  if (typeof valor === 'string') return `el texto «${citar(valor)}»`;
  if (typeof valor === 'number') return `el número ${valor}`;
  if (typeof valor === 'boolean') return `${valor}`;
  return Array.isArray(valor) ? 'una lista' : 'un objeto';
}

function crudo(valor: unknown): string {
  return typeof valor === 'string' ? citar(valor) : JSON.stringify(valor);
}

const esObjeto = (valor: unknown): valor is Readonly<Record<PropertyKey, unknown>> =>
  typeof valor === 'object' && valor !== null;

/** El valor que hay en una ruta del dato, o undefined. */
function enLaRuta(datos: unknown, ruta: readonly PropertyKey[]): unknown {
  let actual: unknown = datos;
  for (const paso of ruta) actual = esObjeto(actual) ? actual[paso] : undefined;
  return actual;
}

/** «items[17] («id») › sha256», a partir de la ruta de Zod. */
function rutaLegible(datos: unknown, ruta: readonly PropertyKey[]): string {
  const tramos: string[] = [];
  let actual: unknown = datos;
  for (const paso of ruta) {
    actual = esObjeto(actual) ? actual[paso] : undefined;
    if (typeof paso === 'number') {
      const id = esObjeto(actual) && typeof actual['id'] === 'string' ? ` («${actual['id']}»)` : '';
      tramos.push(`${tramos.pop() ?? ''}[${paso}]${id}`);
    } else tramos.push(String(paso));
  }
  return tramos.join(' › ');
}

const elementos = (n: number): string => (n === 1 ? '1 elemento' : `${n} elementos`);

function explicar(problema: z.core.$ZodIssue, valor: unknown): string {
  switch (problema.code) {
    case 'invalid_type':
      if (valor === undefined) return 'falta este campo';
      return `se esperaba ${ESPERADOS[problema.expected] ?? problema.expected} y hay ${describir(valor)}`;
    case 'unrecognized_keys': {
      const claves = problema.keys.map((clave) => `«${clave}»`).join(', ');
      return problema.keys.length === 1 ? `sobra el campo ${claves}` : `sobran los campos ${claves}`;
    }
    case 'invalid_value': {
      const [unico, ...otros] = problema.values;
      if (otros.length === 0) return `se esperaba «${crudo(unico)}» y hay ${describir(valor)}`;
      return `«${crudo(valor)}» no es ninguno de los valores admitidos (${problema.values.map(crudo).join(', ')})`;
    }
    case 'invalid_format':
      return `«${crudo(valor)}» no tiene la forma esperada (${problema.pattern ?? problema.format})`;
    case 'too_small':
      if (problema.origin === 'string') return 'no puede estar vacío';
      if (Array.isArray(valor)) {
        const tiene = valor.length === 0 ? 'está vacía' : `tiene ${valor.length}`;
        return `la lista necesita al menos ${elementos(Number(problema.minimum))} y ${tiene}`;
      }
      return problema.inclusive === true
        ? `${crudo(valor)} es menor que ${problema.minimum}`
        : `${crudo(valor)} tiene que ser mayor que ${problema.minimum}`;
    case 'too_big':
      if (Array.isArray(valor)) {
        return `la lista admite como mucho ${elementos(Number(problema.maximum))} y tiene ${valor.length}`;
      }
      return problema.inclusive === true
        ? `${crudo(valor)} es mayor que ${problema.maximum}`
        : `${crudo(valor)} tiene que ser menor que ${problema.maximum}`;
    case 'invalid_union':
      return typeof valor === 'string' || typeof valor === 'number'
        ? `«${crudo(valor)}» no encaja con ninguna de las formas admitidas`
        : 'no encaja con ninguna de las formas admitidas';
    case 'invalid_key':
      return `la clave «${String(problema.path.at(-1))}» no es válida`;
    case 'invalid_element':
    case 'not_multiple_of':
    case 'custom':
      return problema.message;
  }
}

export function validar<T>(esquema: z.ZodType<T>, datos: unknown, origen: string): Validacion<T> {
  const resultado = esquema.safeParse(datos);
  if (resultado.success) return { ok: true, valor: resultado.data };
  return {
    ok: false,
    problemas: resultado.error.issues.map((problema) => {
      const ruta = problema.code === 'invalid_key' ? problema.path.slice(0, -1) : problema.path;
      const donde = rutaLegible(datos, ruta);
      return `${origen}${donde === '' ? '' : ` › ${donde}`}: ${explicar(problema, enLaRuta(datos, problema.path))}.`;
    }),
  };
}
