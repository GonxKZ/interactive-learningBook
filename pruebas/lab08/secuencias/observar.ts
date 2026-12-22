/** Lo que hace el motor en cada caso, dicho igual que lo dice la traza del programa. */
import type { Acceso } from '#dominio/laboratorios/lab08/comun/memoria.ts';
import type { Paso } from '#dominio/laboratorios/lab08/secuencias/hechos.ts';
import { aplicarPlan, montar, planear } from '#dominio/laboratorios/lab08/secuencias/planes.ts';
import type { AccesoRelativo, OperacionObservada } from '../comun/huella.ts';
import type { Caso } from './casos.ts';

/**
 * Lo que hace una copia, sin decir en qué orden: `memmove` no promete ninguno y el de glibc cambia con el
 * tamaño. Se juntan los bytes seguidos que lee y los que escribe.
 */
export function resumirCopia(accesos: readonly AccesoRelativo[]): readonly AccesoRelativo[] {
  return (['lectura', 'escritura'] as const).flatMap((tipo) => {
    const tramos: { desde: number; hasta: number }[] = [];
    const suyos = accesos
      .filter((uno) => uno.tipo === tipo)
      .toSorted((uno, otro) => uno.desplazamiento - otro.desplazamiento);
    for (const { desplazamiento, bytes } of suyos) {
      const ultimo = tramos.at(-1);
      if (ultimo !== undefined && desplazamiento <= ultimo.hasta)
        ultimo.hasta = Math.max(ultimo.hasta, desplazamiento + bytes);
      else tramos.push({ desde: desplazamiento, hasta: desplazamiento + bytes });
    }
    return tramos.map(({ desde, hasta }) => ({ tipo, desplazamiento: desde, bytes: hasta - desde }));
  });
}

const relativos = (accesos: readonly Acceso[]): readonly AccesoRelativo[] =>
  accesos.map(({ tipo, direccion, bytes }) => ({ tipo, desplazamiento: direccion, bytes }));

/** A cuántas casillas de distancia copia un paso, o `null` si no es una copia. */
function deCopia({ hecho }: Paso): number | null {
  if (hecho.tipo === 'corre') return hecho.hacia === 'atras' ? 1 : -1;
  return hecho.tipo === 'muda' ? hecho.a.desde - hecho.de.desde : null;
}

/** Los accesos de una operación, con cada copia resumida. */
function accesosDe(pasos: readonly Paso[]): readonly AccesoRelativo[] {
  const trozos: { readonly distancia: number | null; readonly accesos: AccesoRelativo[] }[] = [];
  const apuntar = (distancia: number | null, accesos: readonly AccesoRelativo[]): void => {
    const ultimo = trozos.at(-1);
    if (accesos.length === 0) return;
    if (ultimo?.distancia === distancia) ultimo.accesos.push(...accesos);
    else trozos.push({ distancia, accesos: [...accesos] });
  };
  for (const paso of pasos) {
    const suyos = relativos(paso.accesos);
    const distancia = deCopia(paso);
    if (distancia !== null) {
      // `erase` lee dos punteros del vector al empezar, y van en el mismo paso que la primera copia.
      const punteros = distancia < 0 && paso === pasos[0] ? 2 : 0;
      apuntar(null, suyos.slice(0, punteros));
      apuntar(distancia, suyos.slice(punteros));
    } else if (paso.hecho.tipo === 'se-muda') {
      // Lee los tres punteros, escribe el número nuevo, copia los demás y guarda los tres punteros.
      apuntar(null, suyos.slice(0, 4));
      apuntar(0, suyos.slice(4, -3));
      apuntar(null, suyos.slice(-3));
    } else apuntar(null, suyos);
  }
  return trozos.flatMap(({ distancia, accesos }) => (distancia === null ? accesos : resumirCopia(accesos)));
}

export function observarMotor({ forma, operaciones }: Caso): readonly OperacionObservada[] {
  let estado = montar(forma);
  return operaciones.map((operacion) => {
    const plan = planear(estado, operacion);
    estado = aplicarPlan(estado, plan);
    const { pasos, resultado } = plan;
    return {
      accesos: accesosDe(pasos),
      resultado: resultado.tipo === 'suma' || resultado.tipo === 'leido' ? String(resultado.valor) : 'nada',
    };
  });
}
