// El barrido lineal, con los huecos de cada intervalo o sin ellos.
import type { Funcion } from './ir.ts';
import { lineasDe } from './vivos.ts';

/** Cada línea tiene dos posiciones: 2n cuando lee y 2n + 1 cuando escribe. */
export type Tramo = { desde: number; hasta: number };
export type Intervalo = { nombre: string; tramos: Tramo[] };

export function intervalosDe(
  funcion: Funcion,
  conHuecos: boolean,
): Intervalo[] {
  const tramos = new Map<string, Tramo[]>(
    funcion.parametros.map((parametro) => [parametro, []]),
  );
  const vive = (nombre: string, desde: number, hasta: number): void => {
    const suyos = tramos.get(nombre) ?? [];
    const ultimo = suyos.at(-1);
    if (ultimo !== undefined && (!conHuecos || desde <= ultimo.hasta + 1))
      ultimo.hasta = Math.max(ultimo.hasta, hasta);
    else suyos.push({ desde, hasta });
    tramos.set(nombre, suyos);
  };
  for (const [lugar, linea] of lineasDe(funcion).entries()) {
    const n = 2 * (lugar + 1);
    for (const nombre of linea.antes) vive(nombre, n - 1, n);
    const { destino } = linea.instruccion;
    if (destino !== null) vive(destino, n + 1, n + 1);
  }
  return [...tramos]
    .filter(([, suyos]) => suyos.length > 0)
    .map(([nombre, suyos]) => ({ nombre, tramos: suyos }));
}

const seacaba = ({ tramos }: Intervalo): number =>
  tramos.at(-1)?.hasta ?? 0;
const empieza = ({ tramos }: Intervalo): number => tramos[0]?.desde ?? 0;
export const sePisan = (uno: Intervalo, otro: Intervalo): boolean =>
  uno.tramos.some((a) =>
    otro.tramos.some((b) => a.desde <= b.hasta && b.desde <= a.hasta),
  );

// region: barrido
export function barrido(
  intervalos: Intervalo[],
  k: number,
): Map<string, number | 'pila'> {
  const sitio = new Map<string, number | 'pila'>();
  const puestos: Intervalo[][] = Array.from({ length: k }, () => []);
  for (const nuevo of intervalos.toSorted(
    (a, b) => empieza(a) - empieza(b),
  )) {
    const estorban = puestos.map((suyos) =>
      suyos.filter((otro) => sePisan(nuevo, otro)),
    );
    const libre = estorban.findIndex((otros) => otros.length === 0);
    // Si no hay sitio, se va a la pila el que acaba más tarde.
    const [ultimo, registro] = estorban
      .flatMap((otros, r) =>
        otros.length === 1 ? otros.map((o) => [o, r] as const) : [],
      )
      .reduce((a, b) => (seacaba(b[0]) > seacaba(a[0]) ? b : a), [
        nuevo,
        -1,
      ] as const);
    const suyo = libre >= 0 ? libre : registro;
    if (libre < 0) sitio.set(ultimo.nombre, 'pila');
    if (suyo < 0) continue;
    if (libre < 0)
      puestos[suyo] = (puestos[suyo] ?? []).filter((o) => o !== ultimo);
    puestos[suyo]?.push(nuevo);
    sitio.set(nuevo.nombre, suyo);
  }
  return sitio;
}
// endregion
