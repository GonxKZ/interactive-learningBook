import { describe, expect, it } from 'vitest';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { defectosDeLaminas } from '#dominio/anatomia/lamina.ts';
import lamina from '../../contenido/laminas/lam-tlb-junto-a-la-mmu/lamina.ts';
import { INICIAL, montaje } from '../../contenido/laminas/lam-tlb-junto-a-la-mmu/montaje.ts';
import type { Estado } from '../../contenido/laminas/lam-tlb-junto-a-la-mmu/montaje.ts';

const PASOS = lamina.recorridos.flatMap(({ id, pasos }) =>
  pasos.map((_, paso): Estado => ({ recorrido: id === 'fallo' ? 'fallo' : 'acierto', paso })),
);
const cuantas = (pieza: string): number =>
  montaje(INICIAL)
    .solidos.filter((solido) => solido.pieza === pieza)
    .reduce((suma, { copias }) => {
      if (copias === undefined) return suma + 1;
      return suma + copias.cuantas.reduce((a, b) => a * b, 1) - (copias.menos === undefined ? 0 : 1);
    }, 0);

describe('la lámina de la TLB', () => {
  it('no tiene defectos de anatomía', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
    expect(defectosDeLaminas([lamina])).toEqual([]);
  });
});

describe('su montaje', () => {
  it('dibuja todas las piezas de la lámina y ninguna que no exista', () => {
    const dibujadas = new Set(montaje(INICIAL).solidos.map(({ pieza }) => pieza));
    expect([...dibujadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });

  it('da a cada sólido un identificador distinto, el mismo en todos los pasos', () => {
    const ids = (estado: Estado) => montaje(estado).solidos.map(({ id }) => id);
    expect(new Set(ids(INICIAL)).size).toBe(ids(INICIAL).length);
    for (const estado of PASOS) expect(ids(estado)).toEqual(ids(INICIAL));
  });

  it('pone las cantidades de verdad', () => {
    // Una de las 72 está fuera de su sitio, abierta.
    expect(cuantas('nucleo/tlb-1')).toBe(1 + 71);
    expect(cuantas('nucleo/tlb-2')).toBe(1 + 3072);
    expect(cuantas('nucleo/recorredor')).toBe(6);
    expect(cuantas('nucleo/cache-de-niveles')).toBe(64);
  });

  it('parte la dirección por el bit 12, a escala', () => {
    const ancho = (pieza: string): number =>
      Math.max(
        ...montaje(INICIAL).solidos.flatMap((solido) =>
          solido.pieza === pieza && solido.forma === 'caja' ? [solido.mide[0]] : [],
        ),
      );
    expect(ancho('direccion/pagina') / ancho('direccion/desplazamiento')).toBeCloseTo(36 / 12);
  });

  it('en reposo no hay ninguna luz', () => {
    expect(montaje(INICIAL).solidos.filter(({ luz = 0 }) => luz > 0)).toEqual([]);
  });

  it.each(PASOS)(
    'en el paso $paso del recorrido «$recorrido» el dato está en la pieza de la que se habla',
    (estado) => {
      const pasos = lamina.recorridos.find(({ id }) => id === estado.recorrido)?.pasos ?? [];
      const encendidas = montaje(estado).solidos.filter(({ luz }) => luz === 1);
      expect(new Set(encendidas.map(({ pieza }) => pieza))).toEqual(
        new Set([pasos[estado.paso ?? 0]?.pieza]),
      );
    },
  );

  it('cuando falta la traducción, la ficha sale de la última tabla y llega a la TLB al apuntarse', () => {
    const donde = (paso: number) =>
      montaje({ recorrido: 'fallo', paso }).solidos.find(({ id }) => id === 'ficha')?.en;
    const enLaTlb = montaje(INICIAL).solidos.find(({ id }) => id === 'ficha')?.en;
    expect(donde(5)).not.toEqual(enLaTlb);
    expect(donde(6)).toEqual(enLaTlb);
    expect(lamina.recorridos.find(({ id }) => id === 'fallo')?.pasos[6]?.pieza).toBe('nucleo/tlb-1/entrada');
  });

  it('se desmonta empezando por la dirección y acabando por el dato', () => {
    const turno = (pieza: string) =>
      Math.min(
        ...montaje(INICIAL).solidos.flatMap((solido) => (solido.pieza === pieza ? [solido.turno ?? 0] : [])),
      );
    const orden = [
      'direccion',
      'nucleo/tlb-1',
      'nucleo/tlb-1/entrada',
      'nucleo/tlb-2',
      'nucleo/recorredor',
      'memoria/tablas',
      'memoria/marco',
    ];
    expect(orden.map(turno)).toEqual(orden.map(turno).sort((a, b) => a - b));
    for (const { turno: cuando = 0 } of montaje(INICIAL).solidos) {
      expect(cuando).toBeGreaterThanOrEqual(0);
      expect(cuando).toBeLessThanOrEqual(1);
    }
  });
});
