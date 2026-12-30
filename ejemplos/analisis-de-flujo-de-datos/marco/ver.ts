// node ver.ts análisis función.ir [entra | vueltas | lista]
import { readFileSync } from 'node:fs';
import { VACIO } from './conjuntos.ts';
import { constantes } from './constantes.ts';
import { definiciones } from './definiciones.ts';
import { disponibles } from './disponibles.ts';
import { de } from './grafo.ts';
import { leer } from './ir.ts';
import { antesDeCada, lineasDe, type Analisis } from './marco.ts';
import { conLista, porVueltas } from './resuelve.ts';
import { tabla } from './tabla.ts';
import { vivas } from './vivas.ts';

const [que = '', archivo = '', como = 'lineas'] = process.argv.slice(2);
const funcion = leer(readFileSync(archivo, 'utf8'));

function ensena<Hecho>(analisis: Analisis<Hecho>): void {
  const { hacia, escribe } = analisis;
  const nombres = funcion.bloques.map((b) => b.nombre);
  const cuando = hacia === 'atras' ? 'al entrar' : 'al salir';
  if (como === 'vueltas') {
    const vueltas: Map<string, Hecho>[] = [];
    porVueltas(funcion, analisis, undefined, ({ deja }) =>
      vueltas.push(new Map(deja)),
    );
    for (const nombre of nombres) {
      console.log(nombre);
      for (const [i, deja] of vueltas.entries())
        console.log(`  vuelta ${i + 1}  ${escribe(de(deja, nombre))}`);
    }
    return;
  }
  if (como === 'lista') {
    const filas = [['se evalúa', cuando, 'quedan en la lista']];
    conLista(
      funcion,
      analisis,
      undefined,
      ({ deja, evaluados }, lista) => {
        const ultimo = evaluados.at(-1) ?? '';
        const quedan = lista.join(', ') || '·';
        filas.push([ultimo, escribe(de(deja, ultimo)), quedan]);
      },
    );
    tabla(filas);
    return;
  }
  const solucion = conLista(funcion, analisis);
  if (como === 'entra') {
    const suyo = hacia === 'atras' ? solucion.deja : solucion.llega;
    tabla([
      ['bloque', 'al entrar'],
      ...nombres.map((n) => [n, escribe(de(suyo, n))]),
    ]);
    return;
  }
  const antes = antesDeCada(funcion, analisis, solucion);
  tabla(
    [...lineasDe(funcion)].flatMap(([nombre, lineas]) => [
      [`${nombre}:`, ''],
      ...lineas.map(({ numero, texto }) => {
        const hecho = antes.get(numero);
        return [`  ${texto}`, hecho === undefined ? '' : escribe(hecho)];
      }),
    ]),
  );
}

const VISTAS: Record<string, () => void> = {
  vivas: () => ensena(vivas),
  definiciones: () => ensena(definiciones(funcion)),
  disponibles: () => ensena(disponibles(funcion)),
  'disponibles-desde-nada': () =>
    ensena({ ...disponibles(funcion), alEmpezar: VACIO }),
  constantes: () => ensena(constantes(funcion)),
};
VISTAS[que]?.();
