/** Cambios pequeños en un archivo cualquiera, de los que hace alguien sin darse cuenta. */
import { crearAzar, elegir, tirarEntero } from '../../src/domain/azar/azar.ts';
import type { Taller } from './defectos-sembrados.ts';

/** Sin lo que obliga a repetirlo todo: ahí no hay nada que se pueda escapar. */
const CANDIDATOS =
  /^(?!herramientas\/calidad\/rapido|datos\/instantanea\/).*\.(?:ts|tsx|astro|css|mdx|md|json|html|mjs|js)$/u;

type Cambio = (lineas: readonly string[], cual: number) => readonly string[];

const enLaLinea =
  (de: RegExp, a: string): Cambio =>
  (lineas, cual) =>
    lineas.map((linea, indice) => (indice === cual ? linea.replace(de, a) : linea));

const CAMBIOS: readonly [Cambio, ...Cambio[]] = [
  (lineas, cual) => lineas.filter((_, indice) => indice !== cual),
  (lineas, cual) => lineas.flatMap((linea, indice) => (indice === cual ? [linea, linea] : [linea])),
  enLaLinea(/\btrue\b/u, 'false'),
  enLaLinea(/\bfalse\b/u, 'true'),
  enLaLinea(/===/u, '!=='),
  enLaLinea(/ < /u, ' <= '),
  enLaLinea(/ \+ /u, ' - '),
  enLaLinea(/\b\d+\b/u, '7'),
  enLaLinea(/\bexport /u, ''),
  enLaLinea(/: string\b/u, ': number'),
  enLaLinea(/'([^']+)'/u, "'otra-cosa'"),
  enLaLinea(/\b([a-zñáéíóú]{5,})\b/u, 'xilofono'),
];

/** Prueba archivos, líneas y cambios hasta dar con uno que cambie algo. La misma semilla da el mismo. */
export function cambiarAlAzar(semilla: number): (taller: Taller) => void {
  return ({ buscar, leer, escribir, borrar }) => {
    const rutas = buscar(CANDIDATOS);
    let azar = crearAzar(semilla);
    const tirar = (maximo: number): number => {
      const tirada = tirarEntero(azar, 0, maximo);
      azar = tirada.azar;
      return tirada.valor;
    };
    for (;;) {
      const ruta = rutas[tirar(rutas.length - 1)] ?? '';
      if (tirar(19) === 0) {
        borrar(ruta);
        return;
      }
      const texto = leer(ruta);
      const lineas = texto.split('\n');
      const cual = tirar(lineas.length - 1);
      const { valor: cambio, azar: siguiente } = elegir(azar, CAMBIOS);
      azar = siguiente;
      const nuevo = cambio(lineas, cual).join('\n');
      if (nuevo.trim() === texto.trim()) continue;
      escribir(ruta, nuevo);
      return;
    }
  };
}
