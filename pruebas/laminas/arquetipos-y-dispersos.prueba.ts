/** Los casos de la lámina, repetidos con el motor del laboratorio 10: los mismos órdenes y los mismos bytes. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-arquetipos-y-dispersos/lamina.ts';
import { REPOSO, estadoDelPaso, montaje } from '#contenido/laminas/lam-arquetipos-y-dispersos/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-arquetipos-y-dispersos/montaje.ts';
import { BYTES, COLUMNAS } from '#contenido/laminas/lam-arquetipos-y-dispersos/mundo.ts';
import type { Componente, Copia, Letra } from '#contenido/laminas/lam-arquetipos-y-dispersos/mundo.ts';
import { medidas, sumar } from '#dominio/laboratorios/lab10/componentes/componentes.ts';
import type { Componente as DelMotor } from '#dominio/laboratorios/lab10/componentes/componentes.ts';
import { dispersosVacios, poner, quitar } from '#dominio/laboratorios/lab10/componentes/dispersos.ts';
import { mudar, sacar, sinTablas } from '#dominio/laboratorios/lab10/componentes/tablas.ts';

const LARGO = { pos: 'posicion', vel: 'velocidad', vida: 'vida', dib: 'dibujo' } as const satisfies Record<
  Componente,
  DelMotor
>;
const CORTOS = ['pos', 'vel', 'vida', 'dib'] as const;
const LETRAS = ['A', 'B', 'C', 'D'] as const;
const MEDIDAS = medidas(16);

const pasosDelCaso = (id: string): readonly { readonly texto: string; readonly estado: Estado }[] =>
  (lamina.recorridos.find((uno) => uno.id === id)?.pasos ?? []).map(({ texto }, i) => ({
    texto,
    estado: estadoDelPaso(id, i),
  }));

/** Los seis nacen por su número y con todo puesto. Hasta la 5 están las cosas del capítulo. */
const LLEVAN: readonly (readonly Componente[])[] = [
  COLUMNAS.D,
  COLUMNAS.A,
  COLUMNAS.B,
  COLUMNAS.A,
  COLUMNAS.B,
  COLUMNAS.C,
];
function sala(cuantas = 6, conVelocidad: readonly number[] = []) {
  let tablas = sinTablas([]);
  let almacenes = dispersosVacios(null);
  const lleva = LLEVAN.map((suyos, quien): readonly Componente[] =>
    conVelocidad.includes(quien) && !suyos.includes('vel') ? [...suyos, 'vel'] : suyos,
  );
  const combinacion = (suyos: readonly Componente[]) =>
    Object.fromEntries(suyos.map((uno) => [LARGO[uno], 1]));
  for (const [quien, suyos] of LLEVAN.slice(0, cuantas).entries()) {
    ({ tablas } = mudar(tablas, quien, combinacion(suyos), MEDIDAS));
    for (const uno of suyos)
      almacenes = poner(almacenes, { indice: quien, componente: LARGO[uno], valor: 1 }, MEDIDAS).dispersos;
  }
  const con = {
    /** Le pone o le quita la velocidad, en los dos sitios. Devuelve los bytes que se han copiado. */
    velocidad(quien: number, pon: boolean): { tablas: number; almacenes: number } {
      const suyos = (lleva[quien] ?? []).filter((uno) => uno !== 'vel');
      const mudanza = mudar(tablas, quien, combinacion(pon ? [...suyos, 'vel'] : suyos), MEDIDAS);
      const cual = { indice: quien, componente: 'velocidad' } as const;
      const hecho = pon ? poner(almacenes, { ...cual, valor: 1 }, MEDIDAS) : quitar(almacenes, cual, MEDIDAS);
      tablas = mudanza.tablas;
      almacenes = hecho.dispersos;
      return { tablas: mudanza.movimiento.bytes, almacenes: hecho.movimiento.bytes };
    },
    rompe(quien: number): { tablas: number; almacenes: number } {
      const mudanza = sacar(tablas, quien, MEDIDAS);
      tablas = mudanza.tablas;
      const hechos = (LLEVAN[quien] ?? []).map((uno) => {
        const hecho = quitar(almacenes, { indice: quien, componente: LARGO[uno] }, MEDIDAS);
        almacenes = hecho.dispersos;
        return hecho.movimiento;
      });
      return { tablas: mudanza.movimiento.bytes, almacenes: sumar(...hechos).bytes };
    },
    /** Lo mismo que cuenta un paso de la lámina, sacado del motor. */
    como(): Pick<Estado, 'tablas' | 'sitio' | 'almacenes' | 'lugar'> {
      const letra = (componentes: readonly DelMotor[]): Letra | undefined =>
        LETRAS.find(
          (una) =>
            COLUMNAS[una].length === componentes.length &&
            COLUMNAS[una].every((uno) => componentes.includes(LARGO[uno])),
        );
      const filas = new Map(
        tablas.tablas.map(({ componentes, filas: suyas }) => [
          letra(componentes),
          suyas.map((una) => una.indice),
        ]),
      );
      return {
        tablas: Object.fromEntries(LETRAS.flatMap((una) => (filas.has(una) ? [[una, filas.get(una)]] : []))),
        sitio: tablas.registro.map((uno) =>
          uno === null || uno === undefined
            ? '–'
            : `${letra(tablas.tablas[uno.tabla]?.componentes ?? []) ?? '?'} ${String(uno.fila)}`,
        ),
        almacenes: {
          pos: almacenes.conjuntos.posicion.densa,
          vel: almacenes.conjuntos.velocidad.densa,
          vida: almacenes.conjuntos.vida.densa,
          dib: almacenes.conjuntos.dibujo.densa,
        },
        lugar: Array.from(
          { length: tablas.registro.length },
          (_, quien) => almacenes.conjuntos.velocidad.dispersa[quien] ?? null,
        ),
      };
    },
  };
  for (const quien of conVelocidad) con.velocidad(quien, true);
  return con;
}
const loSuyo = ({
  tablas,
  sitio,
  almacenes,
  lugar,
}: Estado): ReturnType<ReturnType<typeof sala>['como']> => ({
  tablas,
  sitio,
  almacenes,
  lugar,
});
const bytesDe = (copias: readonly (Copia | undefined)[]): number =>
  copias.flatMap((copia) => copia?.datos ?? []).reduce((suma, uno) => suma + BYTES[uno], 0);
/** Los bytes que enseñan los dados de un caso, en las tablas y en los almacenes. */
const copiados = (id: string): { tablas: number; almacenes: number } => {
  const pasos = pasosDelCaso(id).map(({ estado }) => estado);
  return {
    tablas: bytesDe(pasos.map(({ copia }) => copia)),
    almacenes: bytesDe(pasos.flatMap(({ tapan }) => tapan ?? [])),
  };
};
const final = (id: string): Estado => pasosDelCaso(id).at(-1)?.estado ?? REPOSO;

describe('cada caso acaba como en el motor, y ha copiado los mismos bytes', () => {
  it('antes de la patada y después', () => {
    const mundo = sala();
    expect(loSuyo(estadoDelPaso('la-patada', 0))).toEqual(mundo.como());
    expect(copiados('la-patada')).toEqual(mundo.velocidad(2, true));
    expect(loSuyo(final('la-patada'))).toEqual(mundo.como());
    expect(loSuyo(REPOSO)).toEqual(mundo.como());
  });

  it('la patada al tonel', () => {
    const mundo = sala();
    expect(copiados('la-patada-al-tonel')).toEqual(mundo.velocidad(4, true));
    expect(loSuyo(final('la-patada-al-tonel'))).toEqual(mundo.como());
  });

  it('el barril que se para', () => {
    const mundo = sala(6, [2]);
    expect(copiados('se-para')).toEqual(mundo.velocidad(2, false));
    expect(loSuyo(final('se-para'))).toEqual(mundo.como());
  });

  it('el duende que se duerme', () => {
    const mundo = sala(6, [2]);
    expect(copiados('se-duerme-un-duende')).toEqual(mundo.velocidad(1, false));
    expect(copiados('se-duerme-un-duende')).toEqual({ tablas: 64, almacenes: 8 });
    expect(loSuyo(final('se-duerme-un-duende'))).toEqual(mundo.como());
  });

  it('el barril que se rompe', () => {
    const mundo = sala();
    expect(copiados('se-rompe-el-barril')).toEqual(mundo.rompe(2));
    expect(copiados('se-rompe-el-barril')).toEqual({ tablas: 28, almacenes: 28 });
    expect(loSuyo(final('se-rompe-el-barril'))).toEqual(mundo.como());
  });

  it('la primera flecha', () => {
    expect(loSuyo(estadoDelPaso('una-flecha-nueva', 0))).toEqual(sala(5).como());
    expect(loSuyo(final('una-flecha-nueva'))).toEqual(sala().como());
  });
});

describe('lo que se dibuja', () => {
  const casos = lamina.recorridos.flatMap(({ id }) =>
    pasosDelCaso(id).map((paso, i) => ({ id, i, ...paso })),
  );

  it.each(casos)('$id, paso $i: los dados que viajan enseñan lo que ocupan', ({ estado }) => {
    const { copia } = estado;
    if (copia === undefined) return;
    for (const uno of CORTOS) {
      const suyo = montaje(estado).solidos.find(({ id }) => id === `fila-${String(copia.quien)}/${uno}`);
      const [pone] = suyo?.impresos ?? [];
      if (suyo !== undefined)
        expect(pone !== undefined && 'texto' in pone ? pone.texto : null, uno).toBe(
          copia.datos.includes(uno) ? String(BYTES[uno]) : uno,
        );
    }
  });

  it.each(casos)('$id, paso $i: cada hilo de «sitio» acaba en la fila que dice su casilla', ({ estado }) => {
    if (estado.casillas?.de !== 'sitio') return;
    const { solidos } = montaje(estado);
    for (const quien of estado.casillas.quienes) {
      const hilo = solidos.find(({ id }) => id === `lleva-${String(quien)}`);
      const peana = solidos.find(({ id }) => id === `fila-${String(quien)}/quien`);
      if (estado.sitio[quien] === '–') expect(hilo, String(quien)).toBeUndefined();
      else expect(hilo?.forma === 'hilo' ? hilo.hasta[2] : null).toBeCloseTo(peana?.en[2] ?? Infinity, 9);
    }
  });
});
