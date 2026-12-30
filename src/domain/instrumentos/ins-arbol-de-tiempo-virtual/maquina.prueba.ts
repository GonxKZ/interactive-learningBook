import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { enOrden } from './arbol.ts';
import {
  avanzar,
  aVirtual,
  iniciar,
  lePertenece,
  leToca,
  listas,
  medio,
  pesoDe,
  porOrden,
  puedeElegirse,
  siguiente,
} from './maquina.ts';
import type { Configuracion, Encargo, Estado, Tarea } from './maquina.ts';

const CFS: Configuracion = { reparto: 'cfs', tareas: [], latencia: 48, minima: 6, alDespertar: 'con-margen' };
const tarea = (nombre: string, resto: Partial<Encargo> = {}): Encargo => ({
  nombre,
  nice: 0,
  porcion: 3,
  ...resto,
});
const cfs = (...tareas: readonly Encargo[]): Configuracion => ({ ...CFS, tareas });
const eevdf = (...tareas: readonly Encargo[]): Configuracion => ({ ...CFS, reparto: 'eevdf', tareas });

const correr = (configuracion: Configuracion, pasos: number): Estado => {
  let estado = iniciar(configuracion);
  for (let paso = 0; paso < pasos; paso += 1) ({ estado } = avanzar(estado, { tipo: 'sigue' }));
  return estado;
};
const tira = ({ ratos }: Estado): string =>
  ratos.map(({ quien, desde, hasta }) => `${quien ?? 'p'}${String((hasta - desde) / 1000)}`).join(' ');
const cual = (estado: Estado, nombre: string): Tarea => {
  const encontrada = estado.tareas.find((una) => una.nombre === nombre);
  if (encontrada === undefined) throw new Error(`No hay ninguna ${nombre}`);
  return encontrada;
};

describe('los pesos', () => {
  it('son los de la tabla de Linux', () => {
    expect([-20, -5, 0, 5, 10, 19].map(pesoDe)).toEqual([88_761, 3121, 1024, 335, 110, 15]);
  });

  it('fuera de la tabla se quedan en los extremos', () => {
    expect([-99, 99, 4.9, Number.NaN].map(pesoDe)).toEqual([88_761, 15, 423, 1024]);
  });

  it('frenan o aceleran el reloj de cada una', () => {
    expect(aVirtual(1000, 1024)).toBe(1000);
    expect(aVirtual(1000, 335)).toBe(3057);
    expect(aVirtual(1000, 3121)).toBe(328);
  });
});

describe('CFS', () => {
  it('reparte la latencia a partes iguales entre cuatro iguales (OSTEP, figura 9.4)', () => {
    expect(tira(correr(cfs(tarea('A'), tarea('B'), tarea('C'), tarea('D')), 8))).toBe(
      'A12 B12 C12 D12 A12 B12 C12 D12',
    );
  });

  it('no baja de la porción mínima: con diez, 6 ms y no 4,8', () => {
    const diez = Array.from({ length: 10 }, (_, lugar) => tarea(String.fromCodePoint(65 + lugar)));
    expect(tira(correr(cfs(...diez), 2))).toBe('A6 B6');
  });

  it('con nice −5 y 0 da 36 ms a una y 12 a la otra', () => {
    const estado = iniciar(cfs(tarea('A', { nice: -5 }), tarea('B')));
    expect([cual(estado, 'A'), cual(estado, 'B')].map((una) => lePertenece(estado, una))).toEqual([
      36_142, 11_858,
    ]);
  });

  it('elige a la que lleva menos tiempo virtual, y si empatan, a la primera', () => {
    const estado = iniciar(cfs(tarea('A'), tarea('B')));
    expect(leToca(estado)?.nombre).toBe('A');
    expect(leToca(avanzar(estado, { tipo: 'sigue' }).estado)?.nombre).toBe('B');
  });

  it('la que duerme mucho no vuelve a cobrar lo que no gastó', () => {
    const configuracion = cfs(tarea('A'), tarea('B', { despierta: 100 }));
    // Con 48 ms de latencia, el margen son 24. B vuelve en el 76, y le basta un rato para alcanzar a A.
    expect(cual(correr(configuracion, 3), 'B').virtual).toBe(76_000);
    expect(tira(correr(configuracion, 7))).toBe('A100 B24 A24 B24 A24');
    expect(tira(correr({ ...configuracion, alDespertar: 'el-suyo' }, 9))).toBe('A100 B120 A24');
  });

  it('la que ha dormido poco se queda con su reloj', () => {
    const configuracion = cfs(tarea('A'), tarea('B', { despierta: 20 }));
    const { estado } = avanzar(iniciar(configuracion), { tipo: 'sigue' });
    expect(cual(estado, 'A').virtual).toBe(20_000);
    expect(cual(estado, 'B')).toMatchObject({ virtual: 0, despierta: null });
  });

  it('volver no hace retroceder a la que ya iba por delante', () => {
    const configuracion = cfs(tarea('A', { ritmo: { corre: 30, duerme: 5 } }), tarea('B'));
    const estado = correr(configuracion, 4);
    expect(cual(estado, 'A').virtual).toBe(30_000);
  });
});

describe('EEVDF', () => {
  it('quien pide porciones cortas corre más veces y no corre más', () => {
    const estado = correr(eevdf(tarea('A'), tarea('B'), tarea('C', { porcion: 1 })), 20);
    expect(tira(estado)).toBe('C1 A3 C1 B3 C2 A3 C1 B3 C2 A3 C1 B3 C2 A3 C1 B3 C1');
    expect(estado.tareas.map(({ corrido }) => corrido)).toEqual([12_000, 12_000, 12_000]);
  });

  it('no deja elegir a la que va por delante de la media, aunque su plazo sea el más próximo', () => {
    const { estado } = avanzar(iniciar(eevdf(tarea('A'), tarea('C', { porcion: 1 }))), { tipo: 'sigue' });
    const [a, c] = [cual(estado, 'A'), cual(estado, 'C')];
    expect(c.plazo).toBeLessThan(a.plazo);
    expect(puedeElegirse(estado.tareas, c)).toBe(false);
    expect(leToca(estado)?.nombre).toBe('A');
  });

  it('en CFS, la porción que se pide no cuenta', () => {
    expect(tira(correr(cfs(tarea('A'), tarea('C', { porcion: 1 })), 2))).toBe('A24 C24');
  });

  it('el plazo se cuenta en el reloj de cada una', () => {
    const estado = iniciar(eevdf(tarea('A', { nice: 5 })));
    expect(cual(estado, 'A').plazo).toBe(9170);
    expect(lePertenece(estado, cual(estado, 'A'))).toBe(3000);
    expect(cual(avanzar(estado, { tipo: 'sigue' }).estado, 'A').plazo).toBe(18_340);
  });

  it('si alguien despierta, la interrumpida conserva su plazo', () => {
    const estado = correr(
      eevdf(tarea('A'), tarea('M', { porcion: 0.5, ritmo: { corre: 0.5, duerme: 10 }, despierta: 1 })),
      1,
    );
    expect(tira(estado)).toBe('A1');
    expect(cual(estado, 'A').plazo).toBe(3000);
    expect(leToca(estado)?.nombre).toBe('M');
  });

  it('a la que se durmió habiendo corrido de más se le va perdonando', () => {
    const ritmo = { corre: 2, duerme: 1 };
    const poco = correr(eevdf(tarea('M', { ritmo }), tarea('A')), 2);
    expect(cual(poco, 'M').virtual).toBeGreaterThan(medio(listas(poco)));
    const mucho = correr(eevdf(tarea('M', { ritmo: { corre: 2, duerme: 9 } }), tarea('A')), 4);
    expect(cual(mucho, 'M').despierta).toBeNull();
    expect(medio(listas(mucho)) - cual(mucho, 'M').virtual).toBe(0);
  });

  it('a la que se durmió antes de cobrar lo suyo se le sigue debiendo', () => {
    // A corre 3 ms. M corre 0,5, se le deben todavía y se duerme.
    const estado = correr(eevdf(tarea('A'), tarea('M', { ritmo: { corre: 0.5, duerme: 1 } })), 2);
    const dormida = cual(estado, 'M');
    expect(dormida).toMatchObject({ deuda: 1250, mediaAlDormir: 1750, despierta: 4500, corrido: 500 });
    const vuelta = avanzar(estado, { tipo: 'sigue' }).estado;
    expect(medio(listas(vuelta)) - cual(vuelta, 'M').virtual).toBeCloseTo(1250, 0);
  });
});

describe('dormir y despertar', () => {
  it('si duermen todas, el procesador se para hasta que despierta la primera', () => {
    const inicial = iniciar(cfs(tarea('A', { ritmo: { corre: 1, duerme: 4 } })));
    const { estado, sucesos } = avanzar(avanzar(inicial, { tipo: 'sigue' }).estado, { tipo: 'sigue' });
    expect(tira(estado)).toBe('A1 p4');
    expect(sucesos).toEqual([
      { tipo: 'parado', desde: 1000, hasta: 5000 },
      { tipo: 'despierta', quien: 'A', cuando: 5000, virtual: 1000 },
    ]);
  });

  it('apunta lo que espera cada una desde que despierta', () => {
    const estado = correr(cfs(tarea('A'), tarea('B', { despierta: 10 }), tarea('C', { despierta: 10 })), 4);
    expect(estado.tareas.map(({ esperas }) => esperas)).toEqual([[0], [0], [16_000]]);
  });

  it('dice por qué se para', () => {
    const motivos = (configuracion: Configuracion, pasos: number) => {
      let estado = iniciar(configuracion);
      return Array.from({ length: pasos }, () => {
        const transicion = avanzar(estado, { tipo: 'sigue' });
        ({ estado } = transicion);
        const [corre] = transicion.sucesos;
        return corre?.tipo === 'corre' ? corre.quien + corre.motivo : '';
      });
    };
    expect(
      motivos(cfs(tarea('A'), tarea('M', { despierta: 5, ritmo: { corre: 1, duerme: 100 } })), 3),
    ).toEqual(['Adespiertan', 'Mduerme', 'Aporcion']);
  });

  it('sin tareas no hay nada que hacer', () => {
    const estado = iniciar(cfs());
    expect(siguiente(estado)).toBeNull();
    expect(medio([])).toBe(0);
    expect(avanzar(estado, { tipo: 'sigue' })).toEqual({ estado, sucesos: [{ tipo: 'nadie' }] });
    expect(siguiente(iniciar(cfs(tarea('A', { despierta: 5 }))))).toEqual({ tipo: 'sigue' });
  });
});

/** Tareas cualesquiera, y muchas que duermen a ratos. */
const CUALESQUIERA = fc
  .array(
    fc.record({
      nice: fc.integer({ min: -20, max: 19 }),
      porcion: fc.integer({ min: 1, max: 60 }).map((decimas) => decimas / 10),
      ritmo: fc.option(
        fc.record({
          corre: fc.integer({ min: 1, max: 50 }).map((decimas) => decimas / 10),
          duerme: fc.integer({ min: 1, max: 100 }).map((decimas) => decimas / 10),
        }),
        { nil: undefined },
      ),
    }),
    { minLength: 1, maxLength: 6 },
  )
  .map((todas) =>
    todas.map(({ ritmo, ...suya }, lugar) =>
      tarea('ABCDEF'.charAt(lugar), { ...suya, ...(ritmo && { ritmo }) }),
    ),
  );

describe('ningún reloj vuelve atrás', () => {
  test.prop([fc.constantFrom(cfs, eevdf), CUALESQUIERA], { numRuns: 200 })(
    'ni al despertar, y su barra acaba donde marca',
    (regla, tareas) => {
      let estado = iniciar(regla(...tareas));
      for (let paso = 0; paso < 60; paso += 1) {
        const antes = estado.tareas.map(({ virtual }) => virtual);
        ({ estado } = avanzar(estado, { tipo: 'sigue' }));
        for (const [lugar, { virtual, reloj }] of estado.tareas.entries()) {
          expect(virtual).toBeGreaterThanOrEqual(antes[lugar] ?? 0);
          expect(reloj.at(-1)?.hasta ?? 0).toBe(virtual);
        }
      }
    },
  );

  it('el que más lejos volvía', () => {
    const estado = correr(
      eevdf(
        tarea('A', { nice: 7, porcion: 3.2, ritmo: { corre: 3.9, duerme: 9.1 } }),
        tarea('B', { nice: 10, porcion: 2.1, ritmo: { corre: 3.4, duerme: 0.4 } }),
        tarea('C', { nice: -5, porcion: 4.8, ritmo: { corre: 2.3, duerme: 1.5 } }),
        tarea('D', { nice: -3, porcion: 1.7, ritmo: { corre: 0.9, duerme: 1.6 } }),
      ),
      42,
    );
    expect(Math.min(...estado.tareas.map(({ virtual }) => virtual))).toBeGreaterThan(0);
  });
});

describe('cambiar el nice', () => {
  it('ponerle el que ya tenía no cambia nada', () => {
    const estado = correr(eevdf(tarea('A', { nice: 3 }), tarea('B', { nice: -4 }), tarea('C')), 7);
    for (const { nombre, nice } of estado.tareas) {
      const { estado: despues, sucesos } = avanzar(estado, { tipo: 'nice', quien: nombre, valor: nice });
      expect({ ...despues, retoques: estado.retoques }).toEqual(estado);
      expect(sucesos).toMatchObject([{ tipo: 'nice', quien: nombre, valor: nice }]);
    }
  });

  it('cambia el peso, y el plazo se ajusta a lo que le quedaba', () => {
    const { estado, sucesos } = avanzar(iniciar(eevdf(tarea('A'), tarea('B'))), {
      tipo: 'nice',
      quien: 'B',
      valor: 5,
    });
    expect(cual(estado, 'B')).toMatchObject({ nice: 5, peso: 335, plazo: 9170, virtual: 0 });
    expect(sucesos).toEqual([{ tipo: 'nice', quien: 'B', valor: 5, peso: 335, parte: 335 / 1359 }]);
  });

  it('se queda entre −20 y 19', () => {
    const estado = iniciar(cfs(tarea('A')));
    const poner = (valor: number) =>
      cual(avanzar(estado, { tipo: 'nice', quien: 'A', valor }).estado, 'A').nice;
    expect([-50, 50, 3.7, Number.NaN].map(poner)).toEqual([-20, 19, 3, 0]);
  });

  it('no hace nada si es el mismo o si no existe esa tarea', () => {
    const estado = iniciar(cfs(tarea('A')));
    expect(avanzar(estado, { tipo: 'nice', quien: 'A', valor: 0 }).estado).toEqual(estado);
    expect(avanzar(estado, { tipo: 'nice', quien: 'Z', valor: 3 })).toEqual({
      estado,
      sucesos: [{ tipo: 'no-existe', quien: 'Z' }],
    });
  });
});

describe('el árbol', () => {
  const claves = (estado: Estado) =>
    enOrden(estado.arbol).map(({ clave, valor }) => `${valor}${String(clave)}`);
  const retoques = (estado: Estado) => estado.retoques.map(({ que, quien }) => `${que} ${quien}`);

  it('se ordena por tiempo virtual en CFS y por plazo en EEVDF, y solo tiene a las despiertas', () => {
    const tareas = [tarea('A'), tarea('B', { porcion: 1 }), tarea('C', { despierta: 90 })];
    expect(claves(correr(cfs(...tareas), 1))).toEqual(['B0', 'A24000']);
    expect(claves(correr(eevdf(...tareas), 1))).toEqual(['B2000', 'A3000']);
  });

  it('la que corre sale y vuelve a entrar, y se apunta cada retoque', () => {
    const inicial = iniciar(cfs(...['A', 'B', 'C', 'D', 'E', 'F'].map((nombre) => tarea(nombre))));
    expect(retoques(inicial)).toEqual([]);
    const { estado } = avanzar(inicial, { tipo: 'sigue' });
    expect(retoques(estado)).toEqual(['sale A', 'gira B', 'pinta C', 'entra A', 'gira E']);
    expect(estado.retoques.at(-1)?.arbol).toEqual(estado.arbol);
    // Los de un paso no se juntan con los del siguiente.
    expect(retoques(avanzar(estado, { tipo: 'sigue' }).estado)[0]).toBe('sale B');
  });

  it('la que se duerme sale y no vuelve, y la que despierta entra', () => {
    const configuracion = cfs(tarea('A', { ritmo: { corre: 2, duerme: 30 } }), tarea('B'));
    expect(retoques(correr(configuracion, 1))).toEqual(['sale A']);
    expect(retoques(correr(configuracion, 2))).toEqual(
      ['sale B', 'entra B', 'entra A', 'gira B'].slice(0, 3),
    );
  });

  it('con otro nice se mueve si cambia lo que la ordena', () => {
    const cambiar = (configuracion: Configuracion, quien = 'A') =>
      avanzar(iniciar(configuracion), { tipo: 'nice', quien, valor: 5 }).estado;
    expect(retoques(cambiar(cfs(tarea('A'), tarea('B'))))).toEqual([]);
    const conPlazo = cambiar(eevdf(tarea('A'), tarea('B')));
    expect(retoques(conPlazo)).toEqual(['sale A', 'entra A']);
    expect(claves(conPlazo)).toEqual(['B3000', 'A9170']);
    // La que duerme no está en el árbol, y no hay nada que mover.
    expect(retoques(cambiar(eevdf(tarea('A', { despierta: 9 }), tarea('B'))))).toEqual([]);
  });

  it('si dos empatan, corre la de más a la izquierda, que llegó antes', () => {
    const estado = correr(cfs(tarea('A', { despierta: 24 }), tarea('B')), 1);
    expect(porOrden(estado).map(({ nombre }) => nombre)).toEqual(['A', 'B']);
    expect(leToca(iniciar(cfs(tarea('B'), tarea('A'))))?.nombre).toBe('B');
  });
});

describe('el reloj de cada una', () => {
  const reloj = (estado: Estado, nombre: string) =>
    cual(estado, nombre).reloj.map(({ desde, hasta, peso }) => [desde, hasta, peso]);

  it('crece con lo que corre, de un tirón si no cambia el peso', () => {
    let estado = correr(cfs(tarea('A')), 2);
    expect(reloj(estado, 'A')).toEqual([[0, 96_000, 1024]]);
    ({ estado } = avanzar(estado, { tipo: 'nice', quien: 'A', valor: 5 }));
    ({ estado } = avanzar(estado, { tipo: 'sigue' }));
    expect(reloj(estado, 'A')).toEqual([
      [0, 96_000, 1024],
      [96_000, 96_000 + aVirtual(48_000, 335), 335],
    ]);
  });

  it('lo que se le adelanta al despertar no lo ha corrido', () => {
    const estado = correr(cfs(tarea('A'), tarea('B', { despierta: 96 })), 2);
    expect(reloj(estado, 'B')).toEqual([[0, 72_000, null]]);
    const suyo = correr({ ...cfs(tarea('A'), tarea('B', { despierta: 96 })), alDespertar: 'el-suyo' }, 2);
    expect(reloj(suyo, 'B')).toEqual([]);
  });
});

describe('lo que se miró para elegir', () => {
  it('se guarda con el rato, tal como estaba', () => {
    const { ratos } = correr(eevdf(tarea('A'), tarea('B', { porcion: 1 })), 2);
    expect(ratos.map(({ quien, avanza }) => [quien, avanza])).toEqual([
      ['B', 1000],
      ['A', 3000],
    ]);
    expect(ratos[1]?.elecciones).toEqual([
      {
        cuando: 1000,
        media: 500,
        candidatas: [
          { nombre: 'B', virtual: 1000, plazo: 2000, puede: false },
          { nombre: 'A', virtual: 0, plazo: 3000, puede: true },
        ],
      },
    ]);
  });

  it('si sigue la misma, solo cuando pudo haber sido otra', () => {
    const sola = correr(cfs(tarea('A'), tarea('B', { despierta: 100 })), 3).ratos;
    expect(sola).toHaveLength(1);
    expect(sola[0]?.elecciones).toHaveLength(1);
    expect(sola[0]?.avanza).toBe(100_000);
  });
});

describe('los números de la configuración', () => {
  it('se quedan en lo que el instrumento puede seguir', () => {
    const estado = iniciar({
      ...CFS,
      latencia: 0,
      minima: Number.NaN,
      tareas: Array.from({ length: 20 }, (_, lugar) =>
        tarea(String(lugar), { nice: 40, porcion: 0, ritmo: { corre: 0, duerme: 1e9 }, despierta: 0 }),
      ),
    });
    expect(estado.reglas).toMatchObject({ latencia: 1000, minima: 100 });
    expect(estado.tareas).toHaveLength(12);
    expect(estado.tareas[0]).toMatchObject({
      nice: 19,
      porcion: 100,
      ritmo: { corre: 100, duerme: 10_000_000 },
      despierta: null,
      listaDesde: 0,
    });
  });
});

describe('el reparto a la larga', () => {
  const pesos = fc.array(fc.integer({ min: -5, max: 10 }), { minLength: 2, maxLength: 5 });

  test.prop([pesos, fc.constantFrom('cfs', 'eevdf')])('cada una corre según su peso', (nices, reparto) => {
    const tareas = nices.map((nice, lugar) => tarea(String(lugar), { nice }));
    let estado = iniciar({ ...CFS, reparto, tareas });
    const total = estado.tareas.reduce((suma, { peso }) => suma + peso, 0);
    while (estado.ahora < 5_000_000) ({ estado } = avanzar(estado, { tipo: 'sigue' }));
    for (const { corrido, peso } of estado.tareas)
      expect(Math.abs(corrido / estado.ahora - peso / total)).toBeLessThan(0.02);
  });

  test.prop([pesos])('con EEVDF nadie se aleja de la media más de una porción', (nices) => {
    const tareas = nices.map((nice, lugar) => tarea(String(lugar), { nice, porcion: 1 + lugar }));
    let estado = iniciar(eevdf(...tareas));
    for (let paso = 0; paso < 150; paso += 1) {
      ({ estado } = avanzar(estado, { tipo: 'sigue' }));
      const media = medio(estado.tareas);
      for (const { virtual, peso } of estado.tareas)
        expect(Math.abs(((media - virtual) * peso) / 1024)).toBeLessThanOrEqual(1000 * nices.length + 5);
    }
  });
});
