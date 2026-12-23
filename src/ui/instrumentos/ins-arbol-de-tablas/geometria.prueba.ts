import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { PAGINAS } from '#dominio/instrumentos/ins-arbol-de-tablas/arbol.ts';
import type { Accion, Configuracion, Estado } from '#dominio/instrumentos/ins-arbol-de-tablas/estado.ts';
import { mesaDelArbol } from '#dominio/instrumentos/ins-arbol-de-tablas/instrumento.ts';
import { ajustes, leerDirecciones } from './ajustes.ts';
import { HUECO, alAcabar, dibujar, dondeMirar, rachasDe } from './geometria.ts';
import type { Franja } from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

const { motor, escenarios } = mesaDelArbol;

/** La página de `x`: líneas 170, 341, 170 y 344. */
const X = 0x555555558;

function escena(id: string, historia: 0 | 1 = 0): Configuracion {
  const suya = escenarios.find((una) => una.id === id);
  const configuracion = historia === 0 ? suya?.configuracion : suya?.comparar?.configuracion;
  if (configuracion === undefined) throw new Error(`no hay ninguna escena «${id}»`);
  return configuracion;
}

function historia(configuracion: Configuracion): readonly Estado[] {
  const estados = [motor.iniciar(configuracion)];
  for (let estado = estados[0]; estado !== undefined;) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    estado = motor.reducir(estado, accion).estado;
    estados.push(estado);
  }
  return estados;
}

function enElPaso(configuracion: Configuracion, paso: number): Estado {
  const estado = historia(configuracion).at(paso);
  if (estado === undefined) throw new Error(`no hay paso ${paso}`);
  return estado;
}

const tres = escena('una-sola-pagina');
const juntas = escena('juntas-y-separadas');
const separadas = escena('juntas-y-separadas', 1);

const seTocan = (una: Franja, otra: Franja): boolean =>
  una.y < otra.y + otra.alto && otra.y < una.y + una.alto;

describe('el árbol', () => {
  it('una tabla ocupa los renglones de las páginas a las que lleva', () => {
    const { renglones, huecos, tablas } = dibujar(enElPaso(tres, -1));
    expect(renglones.map(({ pagina, y }) => [pagina - X, y])).toEqual([
      [0, 0],
      [1, 1],
      [512, 2 + HUECO],
    ]);
    expect(huecos).toEqual([{ y: 2, alto: HUECO, paginas: 510 }]);
    expect(tablas.map(({ columna, y, alto }) => [columna, y, alto])).toEqual([
      [0, 0, 3 + HUECO],
      [1, 0, 3 + HUECO],
      [2, 0, 3 + HUECO],
      [3, 0, 2],
      [3, 2 + HUECO, 1],
    ]);
    expect(tablas.map(({ lineas }) => lineas.map(({ linea }) => linea))).toEqual([
      [170],
      [341],
      [170, 171],
      [344, 345],
      [344],
    ]);
  });

  it('las separadas tienen una tabla cada una y las juntas, la misma', () => {
    const altos = (configuracion: Configuracion): readonly number[] =>
      dibujar(enElPaso(configuracion, -1))
        .tablas.filter(({ columna }) => columna === 3)
        .map(({ alto }) => alto);
    expect(altos(juntas)).toEqual([64]);
    expect(altos(separadas)).toEqual(Array.from({ length: 64 }, () => 1));
  });

  it('dice qué línea toca mirar y si está vacía', () => {
    const [, uno, dos, , , , , , ocho] = historia(tres);
    if (uno === undefined || dos === undefined || ocho === undefined) throw new Error('faltan pasos');
    const queToca = (estado: Estado) =>
      dibujar(estado).tablas.flatMap(({ toca, columna }) => (toca === null ? [] : [{ columna, ...toca }]));
    expect(queToca(uno)).toEqual([{ columna: 0, linea: 170, vacia: true, y: 0 }]);
    expect(queToca(dos)).toEqual([{ columna: 1, linea: 341, vacia: true, y: 0 }]);
    expect(queToca(ocho)).toEqual([{ columna: 2, linea: 170, vacia: false, y: 1 }]);
  });

  it('marca por dónde ha pasado la que entra y qué tablas ha habido que crear', () => {
    const nuevas = (paso: number) => dibujar(enElPaso(tres, paso)).tablas.map(({ nueva }) => nueva);
    expect(nuevas(4)).toEqual([false, true, true, true]);
    expect(nuevas(5)).toEqual([false, false, false, false]);
    const pasadas = dibujar(enElPaso(tres, 8)).tablas.map(({ lineas }) =>
      lineas.some(({ pasada }) => pasada),
    );
    expect(pasadas).toEqual([true, true, false, false]);
  });

  it('sin ninguna página queda la primera tabla, vacía', () => {
    expect(dibujar(motor.iniciar({ guion: [] }))).toMatchObject({
      renglones: [],
      alto: 1,
      tablas: [{ y: 0, alto: 1, lineas: [], rachas: [], toca: null }],
    });
  });

  it('nada se pisa y todo cae dentro, con las páginas que sean', () => {
    const pagina = fc.oneof(
      fc.integer({ min: 0, max: PAGINAS - 1 }),
      fc.integer({ min: 0, max: 2000 }),
      fc.integer({ min: 0, max: 60 }).map((veces) => veces * 512 ** 2),
    );
    fc.assert(
      fc.property(fc.uniqueArray(pagina, { maxLength: 30 }), fc.nat({ max: 60 }), (paginas, paso) => {
        const configuracion = { guion: paginas.map((una) => ({ tipo: 'poner', pagina: una }) as const) };
        const estados = historia(configuracion);
        const estado = estados[Math.min(paso, estados.length - 1)];
        if (estado === undefined) throw new Error('una historia sin pasos');
        const { renglones, huecos, tablas, alto } = dibujar(estado);
        const columnas = [
          [...renglones, ...huecos],
          ...[0, 1, 2, 3].map((columna) => tablas.filter((tabla) => tabla.columna === columna)),
          ...tablas.map(({ lineas }) => lineas),
        ];
        for (const columna of columnas) {
          for (const [lugar, una] of columna.entries()) {
            expect(una.y).toBeGreaterThanOrEqual(0);
            expect(una.y + una.alto).toBeLessThanOrEqual(alto);
            for (const otra of columna.slice(lugar + 1)) expect(seTocan(una, otra)).toBe(false);
          }
        }
        for (const tabla of tablas) {
          for (const linea of tabla.lineas) {
            expect(linea.y).toBeGreaterThanOrEqual(tabla.y);
            expect(linea.y + linea.alto).toBeLessThanOrEqual(tabla.y + tabla.alto);
          }
        }
      }),
    );
  });

  it('las piezas que dibuja son las que da el motor', () => {
    for (const estado of [tres, juntas, separadas, escena('libre')].flatMap(historia)) {
      const { tablas, renglones } = dibujar(estado);
      const dibujadas = [
        ...tablas.map(({ id }) => id),
        ...renglones.filter(({ entra }) => !entra).map(({ pagina }) => `pagina-${pagina}`),
      ];
      expect(motor.piezas(estado).filter((id) => !['cuentas', 'la-que-entra'].includes(id))).toEqual(
        dibujadas,
      );
      for (const { id, lineas } of tablas) {
        expect(lineas.map((linea) => linea.id)).toEqual(motor.examinar(estado, id)?.partes);
      }
    }
  });
});

describe('el sitio que se deja', () => {
  it('es desde el principio el que hará falta al final', () => {
    for (const configuracion of [tres, juntas, separadas]) {
      const estados = historia(configuracion);
      const final = estados.at(-1);
      if (final === undefined) throw new Error('una historia sin pasos');
      const suyo = {
        paginas: final.paginas.length,
        tablas: final.tablas.length,
        alto: dibujar(final).alto,
      };
      for (const estado of estados) expect(alAcabar(estado)).toEqual(suyo);
    }
  });
});

describe('el canto', () => {
  it.each([
    [[], []],
    [[3], [[3, 1]]],
    [[3, 4, 5, 9], [[3, 3], [9, 1]]], // prettier-ignore
  ])('de %j salen las rachas %j', (lineas, rachas) => {
    expect(rachasDe(lineas).map(({ desde, cuantas }) => [desde, cuantas])).toEqual(rachas);
  });
});

describe('lo que se mueve', () => {
  it('cada viaje sale de algo que estaba y llega a algo que está', () => {
    for (const configuracion of [tres, escena('libre')]) {
      let anterior = motor.iniciar(configuracion);
      for (let accion = motor.siguiente(anterior); accion !== null; accion = motor.siguiente(anterior)) {
        const { estado, sucesos } = motor.reducir(anterior, accion);
        const suyos = viajes({ sucesos });
        const cual = sucesos[0]?.tipo;
        expect(suyos).toHaveLength(cual === 'empieza' ? 0 : cual === 'puesta' ? 2 : 1);
        for (const { desde, hacia } of suyos) {
          expect(motor.examinar(anterior, desde)).not.toBeNull();
          expect(motor.examinar(estado, hacia)).not.toBeNull();
        }
        anterior = estado;
      }
    }
  });

  it('se mira donde está entrando la página, y después donde ha quedado', () => {
    const mirado = (accion: Accion, desde: Estado): number | null => {
      const { estado, sucesos } = motor.reducir(desde, accion);
      return dondeMirar(estado, sucesos);
    };
    expect(mirado({ tipo: 'guion' }, enElPaso(tres, 0))).toBe(X);
    expect(mirado({ tipo: 'seguir' }, enElPaso(tres, 4))).toBe(X);
    expect(mirado({ tipo: 'guion' }, enElPaso(separadas, 0))).toBe(X - 344 + 15 * 512);
    expect(mirado({ tipo: 'quitar', pagina: X }, enElPaso(tres, 5))).toBeNull();
  });
});

describe('lo que puede hacer el lector', () => {
  it('poner otra página cuesta una tabla más cuanto más lejos, y quitarla las devuelve', () => {
    const una = enElPaso({ guion: [{ tipo: 'poner', pagina: 0x401 }] }, -1);
    const acciones = accionesDelLector(una);
    const cuestan = acciones.map((accion) => {
      let { estado } = motor.reducir(una, accion);
      while (estado.tarea !== null) ({ estado } = motor.reducir(estado, { tipo: 'seguir' }));
      return estado.tablas.length - una.tablas.length;
    });
    expect(cuestan).toEqual([0, 1, 2, 3, -3]);
    expect(acciones.map((accion) => motor.describir(accion, una))).toEqual([
      'Poner la página `0x402000`, a 4 KiB de la más alta',
      'Poner la página `0x601000`, a 2 MiB de la más alta',
      'Poner la página `0x40401000`, a 1 GiB de la más alta',
      'Poner la página `0x8000401000`, a 512 GiB de la más alta',
      'Quitar la página `0x401000`',
    ]);
  });

  it('nada mientras entra una, ni más allá de la última', () => {
    expect(accionesDelLector(enElPaso(tres, 2))).toEqual([]);
    expect(accionesDelLector(motor.iniciar({ guion: [] }))).toEqual([]);
    const ultima = enElPaso({ guion: [{ tipo: 'poner', pagina: PAGINAS - 1 }] }, -1);
    expect(accionesDelLector(ultima)).toEqual([{ tipo: 'quitar', pagina: PAGINAS - 1 }]);
  });
});

describe('los ajustes', () => {
  it.each([
    ['0x401000, 0x7ffd5a3c1000', [0x401, 0x7ffd5a3c1]],
    ['401fff\n402000', [0x401, 0x402]],
    ['0x7FFFFFFFFFFF', [PAGINAS - 1]],
  ])('lee «%s»', (texto, paginas) => {
    expect(leerDirecciones(texto)).toEqual(paginas);
  });

  it.each([
    ['  ', 'Escribe por lo menos una dirección, como 0x401000.'],
    ['0x40g', '«0x40g» no es una dirección del programa. Van de 0x0 a 0x7fffffffffff.'],
    ['0x800000000000', '«0x800000000000» no es una dirección del programa. Van de 0x0 a 0x7fffffffffff.'],
    ['0x401000 0x401008', '«0x401008» cae en la página 0x401000, que ya está en la lista.'],
    ['0x1000 '.repeat(33), 'Caben 32 direcciones, y has escrito 33.'],
  ])('de «%s» dice qué está mal', (texto, error) => {
    expect(leerDirecciones(texto)).toEqual({ error });
  });

  it('un reparto hecho se reconoce, y lo que escribe el lector es suyo', () => {
    const [reparto, direcciones] = ajustes;
    if (reparto?.clase !== 'elegir' || direcciones?.clase !== 'texto') throw new Error('faltan ajustes');
    const libre = escena('libre');
    expect(reparto.leer(libre)).toBe('mias');
    expect(reparto.poner(libre, 'mias')).toBe(libre);
    for (const { valor } of reparto.opciones.slice(1)) {
      const puesta = reparto.poner(libre, valor);
      expect(reparto.leer(puesta)).toBe(valor);
      expect(direcciones.poner(puesta, direcciones.leer(puesta))).toEqual(puesta);
    }
    expect(direcciones.leer(libre)).toBe('0x401000, 0x7ffd5a3c1000');
  });
});
