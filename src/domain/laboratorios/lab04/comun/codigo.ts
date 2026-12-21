/**
 * La declaración escrita en C o en C++, como la vería quien la tiene delante en su editor. El contraste
 * compila exactamente este texto con GCC y con Clang.
 */
import type { Agregado, Lenguaje, Miembro } from './declaracion.ts';

const SANGRIA = '    ';

/** El tipo de un miembro como se escribe: en C, un agregado lleva delante `struct` o `union`. */
function tipoEscrito(tipo: string, lenguaje: Lenguaje, tipos: readonly Agregado[]): string {
  const agregado = tipos.find(({ nombre }) => nombre === tipo);
  return agregado === undefined || lenguaje === 'c++' ? tipo : `${agregado.clase} ${tipo}`;
}

/** Una línea de la declaración: `double b;`. */
export function escribirMiembro(miembro: Miembro, lenguaje: Lenguaje, tipos: readonly Agregado[]): string {
  const tipo = tipoEscrito(miembro.tipo, lenguaje, tipos);
  const delante = [
    miembro.solapable === true ? '[[no_unique_address]] ' : '',
    miembro.alinear === undefined ? '' : `alignas(${miembro.alinear}) `,
  ].join('');
  if (miembro.bits !== undefined) {
    return miembro.anonimo === true
      ? `${tipo} : ${miembro.bits};`
      : `${tipo} ${miembro.nombre} : ${miembro.bits};`;
  }
  const pegado = tipo.endsWith('*') ? tipo : `${tipo} `;
  let detras = '';
  if (miembro.flexible === true) detras = '[]';
  else if (miembro.cuantos !== undefined) detras = `[${miembro.cuantos}]`;
  return `${delante}${pegado}${miembro.nombre}${detras};`;
}

/**
 * `struct`, los atributos y el nombre. C23 no deja poner `alignas` a un tipo, así que en C la alineación
 * va con el atributo de GNU; en C++ se escribe `alignas`.
 */
function cabecera({ nombre, clase, bases = [], empaquetado, alinear }: Agregado, lenguaje: Lenguaje): string {
  const enC = lenguaje === 'c';
  const atributos = [
    ...(empaquetado === true ? ['packed'] : []),
    ...(alinear !== undefined && enC ? [`aligned(${alinear})`] : []),
  ];
  const conAtributos = atributos.length === 0 ? '' : ` __attribute__((${atributos.join(', ')}))`;
  const conAlignas = alinear !== undefined && !enC ? ` alignas(${alinear})` : '';
  const conBases = bases.length === 0 ? '' : ` : ${bases.join(', ')}`;
  return `${clase}${conAtributos}${conAlignas} ${nombre}${conBases}`;
}

/** Un agregado. `tipos` son los agregados que puede nombrar, para saber cómo se escriben. */
export function escribirAgregado(
  agregado: Agregado,
  lenguaje: Lenguaje,
  tipos: readonly Agregado[] = [],
): string {
  if (agregado.miembros.length === 0) return `${cabecera(agregado, lenguaje)} {};`;
  return [
    `${cabecera(agregado, lenguaje)} {`,
    ...agregado.miembros.map((miembro) => `${SANGRIA}${escribirMiembro(miembro, lenguaje, tipos)}`),
    '};',
  ].join('\n');
}

/** Los agregados de los que depende uno, directa o indirectamente, en el orden en que se definieron. */
export function dependencias(tipos: readonly Agregado[], agregado: Agregado): readonly Agregado[] {
  const usados = new Set<string>();
  const pendientes = [agregado];
  for (let actual = pendientes.pop(); actual !== undefined; actual = pendientes.pop()) {
    for (const nombre of [...(actual.bases ?? []), ...actual.miembros.map(({ tipo }) => tipo)]) {
      const suyo = tipos.find((tipo) => tipo.nombre === nombre);
      if (suyo !== undefined && !usados.has(nombre)) {
        usados.add(nombre);
        pendientes.push(suyo);
      }
    }
  }
  return tipos.filter(({ nombre }) => usados.has(nombre));
}

/** El agregado precedido de los que necesita, separados por una línea en blanco. */
export function escribirDeclaraciones(
  tipos: readonly Agregado[],
  agregado: Agregado,
  lenguaje: Lenguaje,
): string {
  return [...dependencias(tipos, agregado), agregado]
    .map((uno) => escribirAgregado(uno, lenguaje, tipos))
    .join('\n\n');
}
