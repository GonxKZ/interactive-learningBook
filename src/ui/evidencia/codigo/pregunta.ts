/**
 * Qué preguntas del capítulo tratan del programa de un listado y vienen después de él.
 *
 * El pie de un listado cuenta cómo acabó cada paso. Si más abajo se le pide al lector que prediga eso mismo,
 * el pie ya le ha dado la respuesta. Un componente se dibuja antes que lo que tiene debajo, así que no puede
 * preguntárselo a la página: se mira en el texto del capítulo.
 *
 * Ante la duda se calla. Callar de más quita una línea del pie; callar de menos destripa una pregunta.
 */

/** Los atributos que distinguen un listado de otro. */
export interface Listado {
  readonly ejemplo: string;
  readonly archivo: string;
  readonly region?: string | undefined;
  readonly resalta?: string | undefined;
  readonly compara?: string | undefined;
}

export interface Pregunta {
  /** Los pasos del ejemplo por los que pregunta o que enseña su respuesta. `null` es el último. */
  readonly pasos: readonly (string | null)[];
}

export interface Contraejemplo {
  readonly ejemplo: string;
  readonly paso: string;
}

const VALOR = String.raw`"[^"]*"|'[^']*'|\{(?:"[^"]*"|'[^']*'|\x60[^\x60]*\x60|[^{}"'\x60])*\}`;
const ETIQUETA = new RegExp(
  String.raw`<(?<cierra>/?)(?<nombre>Codigo|Ejecucion|Medicion|Mito|Predice|Salida)(?![\w.-])(?<resto>(?:${VALOR}|[^"'{>])*)>`,
  'gu',
);
const ATRIBUTO = new RegExp(String.raw`(?<nombre>[\w-]+)\s*=\s*(?<valor>${VALOR})`, 'gu');

/** `"x"`, `{'x'}` y `{6}` sin comillas ni llaves. */
function limpiar(valor: string): string {
  const dentro = valor.startsWith('{') ? valor.slice(1, -1).trim() : valor;
  return /^(["'`])[^]*\1$/u.test(dentro) ? dentro.slice(1, -1) : dentro;
}

function atributosDe(resto: string): ReadonlyMap<string, string> {
  return new Map(
    [...resto.matchAll(ATRIBUTO)].map(({ groups }) => [
      groups?.['nombre'] ?? '',
      limpiar(groups?.['valor'] ?? ''),
    ]),
  );
}

/** De qué ejemplo habla una etiqueta: unas lo dicen en `ejemplo` y otras en `id`. */
const ejemploDe = (nombre: string, atributos: ReadonlyMap<string, string>): string | undefined =>
  atributos.get(nombre === 'Ejecucion' || nombre === 'Medicion' ? 'id' : 'ejemplo');

/** Las preguntas sobre el programa de un listado que vienen después de él, en el orden del texto. */
export function preguntasPendientes(
  texto: string,
  listado: Listado,
  contraejemploDe: (mito: number) => Contraejemplo | null = () => null,
): readonly Pregunta[] {
  const preguntas: { readonly posicion: number; readonly pasos: (string | null)[] }[] = [];
  /** La predicción en la que estamos y si trata del ejemplo; lo que enseña su respuesta también cuenta. */
  let abierta: { readonly posicion: number; readonly pasos: (string | null)[] } | null = null;
  let primero: number | null = null;

  for (const { index: posicion, groups } of texto.matchAll(ETIQUETA)) {
    const nombre = groups?.['nombre'] ?? '';
    if (groups?.['cierra'] === '/') {
      if (nombre === 'Predice') abierta = null;
      continue;
    }
    const atributos = atributosDe(groups?.['resto'] ?? '');
    const paso = atributos.get('paso') ?? null;
    const esDelEjemplo = ejemploDe(nombre, atributos) === listado.ejemplo;
    if (nombre === 'Mito') {
      const contraejemplo = contraejemploDe(Number(atributos.get('n')));
      if (contraejemplo?.ejemplo === listado.ejemplo) {
        preguntas.push({ posicion, pasos: [contraejemplo.paso] });
      }
      continue;
    }
    if (nombre === 'Predice') abierta = { posicion, pasos: [] };
    if (nombre === 'Codigo' && primero === null) {
      const iguales = (['archivo', 'region', 'resalta', 'compara'] as const).every(
        (atributo) => atributos.get(atributo) === listado[atributo],
      );
      if (esDelEjemplo && iguales) primero = posicion;
    }
    if (abierta === null || !esDelEjemplo) continue;
    if (abierta.pasos.length === 0) preguntas.push(abierta);
    abierta.pasos.push(paso);
  }
  // Un listado que no está escrito en el texto lo dibuja otra pieza, y no se sabe dónde cae: cuentan todas.
  const desde = primero ?? -1;
  return preguntas.filter(({ posicion }) => posicion > desde).map(({ pasos }) => ({ pasos }));
}
