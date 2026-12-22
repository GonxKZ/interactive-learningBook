/** El análisis de un texto escrito entero y apretado: lo que guarda la prueba del catálogo. */
import type { Analisis } from '#dominio/laboratorios/lab05/comun/analizador.ts';
import { hijosDe } from '#dominio/laboratorios/lab05/comun/arbol.ts';
import type { Nodo } from '#dominio/laboratorios/lab05/comun/arbol.ts';
import { textoDe } from '#dominio/laboratorios/lab05/comun/frase.ts';
import type { Lenguaje } from '#dominio/laboratorios/lab05/comun/lexico.ts';
import { bytesDe, escribirTipo } from '#dominio/laboratorios/lab05/comun/tipos.ts';
import { estudiar } from '#dominio/laboratorios/lab05/declaraciones/estudio.ts';

/** Los datos propios de un nodo que dicen algo: ni sus hijos, ni su sitio, ni lo que no lleva. */
function propios(nodo: Nodo): string {
  const hijos = new Set<unknown>(hijosDe(nodo));
  return Object.entries(nodo)
    .filter(([clave, valor]) => {
      if (['id', 'desde', 'hasta', 'simbolos', 'regla'].includes(clave) || valor === false) return false;
      if (
        ['bits', 'bases'].includes(clave) &&
        (valor === null || (Array.isArray(valor) && valor.length === 0))
      )
        return false;
      if (Array.isArray(valor)) return !valor.some((uno) => hijos.has(uno));
      return !hijos.has(valor);
    })
    .map(([clave, valor]) => ` ${clave}=${typeof valor === 'string' ? valor : JSON.stringify(valor)}`)
    .join('');
}

/** Un renglón por nodo: en qué pasos se abre y se cierra, qué trozo del texto ocupa y qué símbolos son suyos. */
function arbol({ nodos, padres, simbolos, momentos }: Analisis): string[] {
  const renglones: string[] = [];
  const bajar = (nodo: Nodo, hondo: number): void => {
    const { abre = -1, cierra = -1 } = momentos[nodo.id] ?? {};
    const suyos = nodo.simbolos.map((indice) => simbolos[indice]?.texto ?? '?').join(' ');
    renglones.push(
      `${' '.repeat(hondo)}${nodo.regla} ${abre}-${cierra} ${nodo.desde}:${nodo.hasta} «${suyos}»${propios(nodo)}`,
    );
    for (const hijo of hijosDe(nodo)) bajar(hijo, hondo + 1);
  };
  for (const [id, padre] of Object.entries(padres)) {
    const nodo = nodos[id];
    if (padre === null && nodo !== undefined) bajar(nodo, 0);
  }
  return renglones;
}

export function volcar(texto: string, lenguaje: Lenguaje): string {
  const { analisis, nombres, errores } = estudiar(texto, lenguaje);
  const { pasos, abiertos } = analisis;
  const conSuSitio = ({ desde, hasta }: { readonly desde: number; readonly hasta: number }): string =>
    `${desde}:${hasta} «${texto.slice(desde, hasta)}»`;
  return [
    texto,
    ...arbol(analisis),
    ...abiertos.map((uno) => `a medias, dentro de ${uno.padre ?? 'nada'}: ${conSuSitio(uno)}`),
    pasos.map(({ clase, simbolos }) => `${clase}(${simbolos.length})`).join(' '),
    ...nombres.flatMap(({ declarado, frase, pasoDelTipo }) => {
      const { nombre, que, lectura, enPlantilla, sueltas } = declarado;
      const tipo = lectura.tipo === null ? 'sin tipo' : escribirTipo(lectura.tipo, '', { lenguaje });
      const bytes = lectura.tipo === null ? null : bytesDe(lectura.tipo);
      return [
        `${que}${enPlantilla ? ' de plantilla' : ''} ${nombre}: ${tipo}; ${bytes ?? '?'} bytes; paso ${pasoDelTipo}; ${sueltas.join(' ')}`,
        ` ${textoDe(frase)}`,
      ];
    }),
    ...errores.map(
      (error) => `paso ${error.paso}, ${conSuSitio(error)} ${error.regla ?? 'sintaxis'}: ${error.mensaje}`,
    ),
  ].join('\n');
}
