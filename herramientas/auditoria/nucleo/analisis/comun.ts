/** Piezas comunes a los análisis: cómo se nombra a un implicado y cómo se cuentan los lados. */
import type { Caja, Exceso } from '../caja.ts';
import type { Implicado } from '../defectos.ts';
import { cifra } from '../formato.ts';
import type { Instantanea } from '../instantanea.ts';

export function implicado(instantanea: Instantanea, elemento: number, caja?: Caja | null): Implicado {
  const medido = instantanea.elementos[elemento];
  return {
    elemento,
    selector: medido?.selector ?? `elemento ${elemento}`,
    descripcion: medido?.descripcion ?? `elemento ${elemento}`,
    caja: caja === undefined ? (medido?.caja ?? null) : caja,
  };
}

export function nombre(instantanea: Instantanea, elemento: number): string {
  return instantanea.elementos[elemento]?.descripcion ?? `elemento ${elemento}`;
}

/** «a», «a y b», «a, b y c». */
export function enumerar(partes: readonly string[]): string {
  if (partes.length <= 1) return partes.join('');
  return `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
}

/** «4 px por la izquierda y 6 px por la derecha», con los lados que superan la tolerancia. */
export function lados(exceso: Exceso, tolerancia: number): string | null {
  const nombres: readonly [keyof Exceso, string][] = [
    ['izquierda', 'por la izquierda'],
    ['derecha', 'por la derecha'],
    ['arriba', 'por arriba'],
    ['abajo', 'por abajo'],
  ];
  const partes = nombres
    .filter(([lado]) => exceso[lado] > tolerancia)
    .map(([lado, texto]) => `${cifra(exceso[lado])} px ${texto}`);
  return partes.length === 0 ? null : enumerar(partes);
}

/** El mayor exceso por cada lado de varios. */
export function peorExceso(excesos: readonly Exceso[]): Exceso {
  return {
    izquierda: Math.max(0, ...excesos.map((exceso) => exceso.izquierda)),
    derecha: Math.max(0, ...excesos.map((exceso) => exceso.derecha)),
    arriba: Math.max(0, ...excesos.map((exceso) => exceso.arriba)),
    abajo: Math.max(0, ...excesos.map((exceso) => exceso.abajo)),
  };
}

/** Agrupa por una clave conservando el orden de la primera aparición. */
export function agrupar<T>(lista: readonly T[], clave: (elemento: T) => string): readonly (readonly T[])[] {
  const grupos = new Map<string, T[]>();
  for (const elemento of lista) {
    const k = clave(elemento);
    const grupo = grupos.get(k);
    if (grupo === undefined) grupos.set(k, [elemento]);
    else grupo.push(elemento);
  }
  return [...grupos.values()];
}
