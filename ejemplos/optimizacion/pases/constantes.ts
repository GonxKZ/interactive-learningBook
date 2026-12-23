// Lo que siempre vale lo mismo, calculado antes de ejecutar.
import { caminos } from './caminos.ts';
import { sustituye } from './comun.ts';
import { calcula } from './ejecuta.ts';
import { sucesores } from './grafo.ts';
import { esVariable, type Bloque, type Funcion } from './ir.ts';

/** Qué vale cada nombre: un número o «varía». Si no está, no se sabe. */
export type Valores = Map<string, string>;

export function averigua(
  { parametros, bloques }: Funcion,
  mirandoLosSi = true,
): Valores {
  const valores: Valores = new Map(parametros.map((p) => [p, 'varía']));
  const flechas = new Set<string>();
  const lee = (o: string) => (esVariable(o) ? valores.get(o) : o);
  const seLlega = ({ nombre }: Bloque): boolean =>
    nombre === bloques[0]?.nombre ||
    bloques.some((b) => flechas.has(`${b.nombre} ${nombre}`));

  // region: junta
  function junta(vistos: (string | undefined)[]): string | undefined {
    const distintos = new Set(vistos.filter((v) => v !== undefined));
    const [uno] = distintos;
    return distintos.size > 1 ? 'varía' : uno;
  }
  // endregion

  // region: sigue
  /** Los bloques a los que se puede ir desde este, según se sabe. */
  function sigue({ final }: Bloque): string[] {
    if (final.clase !== 'si' || !mirandoLosSi) return sucesores(final);
    const condicion = lee(final.condicion);
    if (condicion === undefined) return [];
    if (condicion === 'varía') return sucesores(final);
    return [condicion === '1' ? final.cierto : final.falso];
  }
  // endregion

  function vale(bloque: Bloque, lugar: number): string | undefined {
    const i = bloque.instrucciones[lugar];
    if (i === undefined) return undefined;
    // region: phi
    if (i.operacion === 'phi') {
      const llegan = i.operandos.filter((_, cual) =>
        flechas.has(`${i.vienen[cual]} ${bloque.nombre}`),
      );
      return junta(llegan.map(lee));
    }
    // endregion
    const [a, b = '1'] = i.operandos.map(lee);
    if (i.operandos.map(lee).includes('varía')) return 'varía';
    if (a === undefined || b === undefined) return undefined;
    const cuenta = calcula(i.operacion, BigInt(a), BigInt(b));
    return 'da' in cuenta ? String(cuenta.da) : 'varía';
  }

  let cambia = true;
  while (cambia) {
    cambia = false;
    for (const bloque of bloques.filter(seLlega)) {
      for (const [lugar, { destino }] of bloque.instrucciones.entries()) {
        const ahora = destino === null ? undefined : vale(bloque, lugar);
        if (destino === null || ahora === undefined) continue;
        if (valores.get(destino) !== ahora) cambia = true;
        valores.set(destino, ahora);
      }
      for (const a of sigue(bloque)) {
        if (flechas.has(`${bloque.nombre} ${a}`)) continue;
        flechas.add(`${bloque.nombre} ${a}`);
        cambia = true;
      }
    }
  }
  return valores;
}

export function constantes(funcion: Funcion): Funcion {
  const valores = averigua(funcion);
  const sabe = (o: string): string | null => {
    const valor = valores.get(o);
    return valor === undefined || valor === 'varía' ? null : valor;
  };
  const nueva = sustituye(funcion, (o) => sabe(o) ?? o);
  for (const bloque of nueva.bloques)
    bloque.instrucciones = bloque.instrucciones.filter(
      ({ destino }) => destino === null || sabe(destino) === null,
    );
  return caminos(nueva, false);
}
