/** Lo que se puede señalar: lo que se ha escrito, el paquete con sus elementos y lo que va quedando. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { escribir, valorDe } from './arbol.ts';
import type { Nodo } from './arbol.ts';
import type { Estado } from './estado.ts';
import { idDeElemento } from './textos.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

export const PRIMER_NIVEL: readonly IdPieza[] = ['escrito', 'paquete', 'queda'];

/** Los elementos que le faltan a la expansión que está a medias, o `null` si ninguna lo está. */
function aMedias(nodo: Nodo): readonly string[] | null {
  switch (nodo.clase) {
    case 'nombre':
      return null;
    case 'parentesis':
      return aMedias(nodo.dentro);
    case 'operacion':
      return aMedias(nodo.izquierda) ?? aMedias(nodo.derecha);
    case 'plegado':
      return nodo.quedan ?? aMedias(nodo.patron);
    case 'llamada':
      for (const { patron, quedan } of nodo.argumentos) {
        const suyos = quedan ?? aMedias(patron);
        if (suyos !== null) return suyos;
      }
      return null;
  }
}

export const quedanPuntos = ({ arbol }: Estado): boolean => escribir(arbol).includes('...');

/** Los que le quedan por repartir a la expansión de ahora. Al empezar otra, el paquete vuelve a estar entero. */
export const porRepartir = (estado: Estado): readonly string[] =>
  estado.roto || !quedanPuntos(estado) ? [] : (aMedias(estado.arbol) ?? estado.elementos);

const elemento = (estado: Estado, lugar: number, cual: string): PiezaViva => ({
  id: idDeElemento(lugar),
  padre: 'paquete',
  nombre: `\`${cual}\`, el ${lugar + 1}.º`,
  valor: porRepartir(estado).includes(cual) ? 'por repartir' : 'repartido',
  explicacion: 'Cada elemento tiene su propio tipo, y se pone en el sitio de `n` en una de las copias.',
  partes: [],
  relaciones: [],
});

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { texto, elementos, arbol, roto } = estado;
  switch (id) {
    case 'escrito':
      return {
        id,
        padre: null,
        nombre: 'Lo que se escribe',
        categoria: 'norma',
        valor: `\`${texto}\``,
        explicacion: 'El patrón es lo que hay a la izquierda de cada juego de puntos. Es lo que se copia.',
        termino: 'expansion-de-paquete',
        cita: { recurso: NORMA, lugar: '§13.7.4, párrs. 5 y 8' },
        partes: [],
        relaciones: [{ tipo: 'transforma', hacia: 'queda', explicacion: 'Con una copia por elemento.' }],
      };
    case 'paquete':
      return {
        id,
        padre: null,
        nombre: 'El paquete `n`',
        valor:
          elementos.length === 0
            ? 'vacío'
            : `${porRepartir(estado).length} por repartir de ${elementos.length}`,
        explicacion: 'Los argumentos con los que se ha llamado, en su orden.',
        termino: 'paquete-de-parametros',
        partes: elementos.map((_, lugar) => idDeElemento(lugar)),
        relaciones: [],
      };
    case 'queda': {
      const vale = valorDe(arbol);
      return {
        id,
        padre: null,
        nombre: 'Lo que queda',
        categoria: 'norma',
        valor: roto ? 'no compila' : `\`${escribir(arbol)}\``,
        explicacion: quedanPuntos(estado)
          ? 'Mientras queden puntos, `n` son los elementos que faltan.'
          : 'Es lo que compila el compilador, como si se hubiera escrito a mano.',
        ...(vale === null || roto
          ? {}
          : { cifras: [{ nombre: 'Vale', valor: String(vale), categoria: 'norma' }] }),
        partes: [],
        relaciones: [],
      };
    }
    default: {
      const lugar = elementos.findIndex((_, i) => idDeElemento(i) === id);
      const cual = elementos[lugar];
      return cual === undefined ? null : elemento(estado, lugar, cual);
    }
  }
}
