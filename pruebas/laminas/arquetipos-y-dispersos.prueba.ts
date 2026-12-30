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
function sala(
  cuantas = 6,
  conVelocidad: readonly number[] = [],
  grupo: Parameters<typeof dispersosVacios>[0] = null,
) {
  let tablas = sinTablas([]);
  let almacenes = dispersosVacios(grupo);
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
          uno === null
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
/** Los bytes que enseñan los dados de unos pasos, en las tablas y en los almacenes. */
const copiadosEn = (pasos: ReturnType<typeof pasosDelCaso>): { tablas: number; almacenes: number } => ({
  tablas: bytesDe(pasos.map(({ estado: { copia } }) => copia)),
  almacenes: bytesDe(pasos.flatMap(({ estado: { tapan } }) => tapan ?? [])),
});
const copiados = (id: string): { tablas: number; almacenes: number } => copiadosEn(pasosDelCaso(id));
const final = (id: string): Estado => pasosDelCaso(id).at(-1)?.estado ?? REPOSO;
/** A qué altura del dibujo está una fila, sacada de un paso en el que hay alguien en ella. */
const dondeEsta = (casilla: string): number => {
  const conAlguien = [estadoDelPaso('la-patada', 0), REPOSO].find(({ sitio }) => sitio.includes(casilla));
  const quien = conAlguien?.sitio.indexOf(casilla) ?? -1;
  const peana = montaje(conAlguien ?? REPOSO).solidos.find(({ id }) => id === `fila-${String(quien)}/quien`);
  return peana?.en[2] ?? Infinity;
};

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

  it('el barril que se rompe, y después el tonel', () => {
    const mundo = sala();
    const [delBarril, conElTonelRoto] = [
      pasosDelCaso('se-rompe-el-barril').slice(0, 4),
      final('se-rompe-el-barril'),
    ];
    expect(copiadosEn(delBarril)).toEqual(mundo.rompe(2));
    expect(copiadosEn(delBarril)).toEqual({ tablas: 28, almacenes: 28 });
    expect(loSuyo(delBarril.at(-1)?.estado ?? REPOSO)).toEqual(mundo.como());
    // La B se queda sin filas y no desaparece.
    expect(copiadosEn(pasosDelCaso('se-rompe-el-barril').slice(4))).toEqual(mundo.rompe(4));
    expect(loSuyo(conElTonelRoto)).toEqual(mundo.como());
    expect(conElTonelRoto.tablas.B).toEqual([]);
  });

  it('con un grupo, la posición del barril se cambia por la del árbol', () => {
    const mundo = sala(6, [], ['posicion', 'velocidad']);
    expect(loSuyo(estadoDelPaso('con-un-grupo', 0))).toEqual(mundo.como());
    expect(copiados('con-un-grupo').almacenes).toBe(mundo.velocidad(2, true).almacenes);
    expect(copiados('con-un-grupo').almacenes).toBe(16);
    expect(loSuyo(final('con-un-grupo'))).toEqual(mundo.como());
    const { pos, vel } = final('con-un-grupo').almacenes;
    expect(pos.slice(0, vel.length)).toEqual(vel);
  });

  it('la primera flecha', () => {
    expect(loSuyo(estadoDelPaso('una-flecha-nueva', 0))).toEqual(sala(5).como());
    expect(loSuyo(final('una-flecha-nueva'))).toEqual(sala().como());
  });
});

describe('la mudanza a la que se le olvida la segunda casilla', () => {
  const pasos = pasosDelCaso('sin-corregir').map(({ estado }) => estado);

  it('deja a todas donde las deja el motor, y solo se equivoca en la casilla del tonel', () => {
    const mundo = sala(6, [2]);
    const [rueda, , vuelve] = pasos;
    const conElFallo = () => {
      const bien = mundo.como();
      return { ...bien, sitio: bien.sitio.with(4, 'B 1') };
    };
    expect(rueda && loSuyo(rueda)).toEqual(conElFallo());
    mundo.velocidad(2, false);
    expect(vuelve && loSuyo(vuelve)).toEqual(conElFallo());
  });

  it('los dos golpes son al tonel, y el tonel no pierde ningún punto', () => {
    const vidaEnLaFila1 = pasos.map(({ tablas, vidas = {}, sobran }) => vidas[tablas.B?.[1] ?? -1] ?? sobran);
    expect(vidaEnLaFila1).toEqual([7, 4, 5, 2]);
    expect(pasos.map(({ vidas }) => vidas?.[4])).toEqual([7, 7, 7, 7]);
    expect(pasos.map(({ golpe }) => golpe)).toEqual([undefined, 'nadie', undefined, 2]);
  });

  it('en el dibujo se leen los puntos de la fila que recibe el golpe', () => {
    const pone = (paso: number, id: string): string | null => {
      const [uno] =
        montaje(estadoDelPaso('sin-corregir', paso)).solidos.find((solido) => solido.id === id)?.impresos ??
        [];
      return uno !== undefined && 'texto' in uno ? uno.texto : null;
    };
    expect([pone(0, 'sobra/vida'), pone(1, 'sobra/vida'), pone(1, 'fila-4/vida')]).toEqual(['7', '4', '7']);
    expect([pone(2, 'fila-2/vida'), pone(3, 'fila-2/vida'), pone(3, 'fila-4/vida')]).toEqual(['5', '2', '7']);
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
      const casilla = estado.sitio[quien] ?? '–';
      const hilo = solidos.find(({ id }) => id === `lleva-${String(quien)}`);
      if (casilla === '–') expect(hilo, String(quien)).toBeUndefined();
      else expect(hilo?.forma === 'hilo' ? hilo.hasta[2] : null).toBeCloseTo(dondeEsta(casilla), 9);
    }
  });

  it('al dibujar, los hilos de los almacenes salen rectos, y al mover, no', () => {
    const tuerce = (id: string, paso: number, cuales: string): readonly number[] =>
      montaje(estadoDelPaso(id, paso))
        .solidos.filter((uno) => uno.id.startsWith(cuales) && uno.forma === 'hilo')
        .map((uno) => ('hasta' in uno ? Math.abs(uno.hasta[0] - uno.en[0]) : 0));
    expect(Math.max(...tuerce('dibujar', 1, 'dibuja-'))).toBeCloseTo(0, 9);
    expect(Math.max(...tuerce('avanzar', 4, 'salta-'))).toBeGreaterThan(1);
    expect(Math.max(...tuerce('con-un-grupo', 2, 'salta-'))).toBeCloseTo(0, 9);
  });
});
