import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { PAGINAS } from '#dominio/instrumentos/ins-arbol-de-tablas/arbol.ts';
import type {
  Accion,
  Configuracion,
  Estado,
  Suceso,
} from '#dominio/instrumentos/ins-arbol-de-tablas/estado.ts';
import { mesaDelArbol } from '#dominio/instrumentos/ins-arbol-de-tablas/instrumento.ts';
import { ajustes, leerDirecciones } from './ajustes.ts';
import {
  BORDE,
  CANTO,
  HUECO,
  NUMERO,
  alAcabar,
  deCerca,
  dibujar,
  dondeMirar,
  guardadaEn,
  rachasDe,
} from './geometria.ts';
import type { Dibujado, Franja } from './geometria.ts';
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

describe('con pocas páginas', () => {
  it('cada tabla va con la primera de sus páginas, y cada línea, con la hoja a la que lleva', () => {
    const { renglones, huecos, tablas, mazos, alto } = dibujar(enElPaso(tres, -1));
    expect(renglones.map(({ pagina, y }) => [pagina - X, y])).toEqual([
      [0, 0],
      [1, 1],
      [512, 2 + HUECO],
    ]);
    expect(huecos).toEqual([{ y: 2, alto: HUECO, paginas: 510 }]);
    expect(tablas.map(({ columna, y }) => [columna, y])).toEqual([
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [3, 2 + HUECO],
    ]);
    expect(tablas.map(({ lineas }) => lineas.map(({ linea, y }) => [linea, y]))).toEqual([
      [[170, 0]],
      [[341, 0]],
      [[170, 0], [171, 2 + HUECO]], // prettier-ignore
      [[344, 0], [345, 1]], // prettier-ignore
      [[344, 2 + HUECO]],
    ]);
    expect(mazos).toEqual([]);
    expect(alto).toBe(3 + HUECO);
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
    const clases = (paso: number) => dibujar(enElPaso(tres, paso)).hilos.map(({ clase }) => clase);
    expect(clases(1)).toEqual(['vacio']);
    expect(clases(8)).toEqual(['pasado', 'pasado', 'puesto', 'puesto']);
    expect(clases(15)).toEqual(['puesto', 'puesto', 'puesto', 'puesto', 'puesto', 'puesto', 'puesto']);
  });

  it('sin ninguna página queda la primera tabla, vacía', () => {
    expect(dibujar(motor.iniciar({ guion: [] }))).toMatchObject({
      renglones: [],
      alto: 1,
      hilos: [],
      tablas: [{ y: 0, alto: 1, lineas: [], rachas: [], toca: null }],
    });
  });
});

describe('con muchas', () => {
  const conSucesos = (configuracion: Configuracion, paso: number): Dibujado => {
    let antes: Estado | null = null;
    let ahora = motor.iniciar(configuracion);
    let sucesos: readonly Suceso[] = [];
    for (let dado = 0; dado < paso; dado += 1) {
      const accion = motor.siguiente(ahora);
      if (accion === null) throw new Error(`no hay paso ${paso}`);
      antes = ahora;
      ({ estado: ahora, sucesos } = motor.reducir(ahora, accion));
    }
    return dibujar(ahora, sucesos, antes);
  };

  it('de cada hoja asoma el borde, menos de la última que ha entrado', () => {
    const { renglones, alto } = conSucesos(separadas, 2);
    expect(renglones).toHaveLength(32);
    expect(renglones.filter(deCerca).map(({ pagina }) => pagina)).toEqual([X - 344 + 31 * 512]);
    expect(renglones.map(({ y }) => y)).toEqual(renglones.map((_, lugar) => lugar * BORDE));
    expect(alto).toBe(31 * BORDE + 1);
    expect(renglones.map(({ nueva }) => nueva)).toEqual(renglones.map((_, lugar) => lugar >= 16));
  });

  it('las separadas son dos mazos, y las juntas, uno y una sola tabla que lo lleva todo', () => {
    const mazos = (configuracion: Configuracion) =>
      conSucesos(configuracion, 4).mazos.map(({ id, columna, y, alto }) => [id, columna, y, alto]);
    const entero = [0, 63 * BORDE + 1];
    expect(mazos(juntas)).toEqual([['paginas', 4, ...entero]]);
    expect(mazos(separadas)).toEqual([
      ['piso-0', 3, ...entero],
      ['paginas', 4, ...entero],
    ]);
  });

  it('la que está sola en su columna va en el centro desde el principio', () => {
    const centro = (63 * BORDE) / 2;
    for (const paso of [1, 2, 3, 4]) {
      const solas = (configuracion: Configuracion): readonly number[] =>
        conSucesos(configuracion, paso)
          .tablas.filter(({ columna }) => columna < 3)
          .map(({ y }) => y);
      expect(solas(juntas)).toEqual([centro, centro, centro]);
      expect(solas(separadas)).toEqual([centro, centro, centro]);
    }
  });

  it('escritas del revés, el sitio de cada hoja no cambia mientras entran', () => {
    const paginas = Array.from({ length: 32 }, (_, i) => 31 - i);
    const estados = historia({ guion: paginas.map((pagina) => ({ tipo: 'poner', pagina })) });
    const altos = estados
      .filter(({ tarea, guion }) => tarea !== null || guion.length > 0)
      .map((estado) => Math.max(alAcabar(estado).alto, dibujar(estado).alto));
    expect(new Set(altos)).toEqual(new Set([30 * BORDE + 2]));
  });

  it('las tablas nuevas de una tanda son las suyas', () => {
    const nuevas = (paso: number): number =>
      conSucesos(separadas, paso).tablas.filter(({ nueva }) => nueva).length;
    expect([1, 2, 3, 4].map(nuevas)).toEqual([18, 16, 16, 16]);
  });
});

describe('con las páginas que sean', () => {
  const pagina = fc.oneof(
    fc.integer({ min: 0, max: PAGINAS - 1 }),
    fc.integer({ min: 0, max: 2000 }),
    fc.integer({ min: 0, max: 60 }).map((veces) => veces * 512 ** 2),
  );
  const unDibujo = fc
    .tuple(fc.uniqueArray(pagina, { maxLength: 30 }), fc.nat({ max: 160 }))
    .map(([paginas, paso]) => {
      const estados = historia({ guion: paginas.map((una) => ({ tipo: 'poner', pagina: una })) });
      const estado = estados[Math.min(paso, estados.length - 1)];
      if (estado === undefined) throw new Error('una historia sin pasos');
      return dibujar(estado);
    });

  it('nada de lo que se ve de cerca se pisa, y todo cae dentro', () => {
    fc.assert(
      fc.property(unDibujo, ({ renglones, huecos, tablas, alto }) => {
        const hoja = ({ y }: Franja): Franja => ({ y, alto: 1 });
        const columnas = [
          [...renglones.filter(deCerca), ...huecos],
          ...[0, 1, 2, 3].map((columna) =>
            tablas.filter((tabla) => tabla.columna === columna && deCerca(tabla)).map(hoja),
          ),
          ...[0, 1, 2, 3].map((columna) =>
            tablas
              .filter((tabla) => tabla.columna === columna)
              .flatMap(({ lineas }) => lineas.filter(deCerca).map(hoja)),
          ),
        ];
        for (const columna of columnas) {
          for (const [lugar, una] of columna.entries()) {
            expect(una.y).toBeGreaterThanOrEqual(0);
            for (const otra of columna.slice(lugar + 1)) expect(seTocan(una, otra)).toBe(false);
          }
        }
        const final = tablas.length > 0 ? Math.max(alto, ...tablas.map(({ y }) => y + 1)) : alto;
        for (const { y } of [...renglones, ...tablas]) expect(y + 1).toBeLessThanOrEqual(final);
      }),
    );
  });

  it('de cada línea sale un hilo, y llega a la altura de su número o de su hoja', () => {
    fc.assert(
      fc.property(unDibujo, ({ tablas, hilos }) => {
        const lineas = tablas.flatMap(({ lineas: suyas, columna }) =>
          suyas.map((linea) => ({ ...linea, columna })),
        );
        const vacias = tablas.filter(({ toca }) => toca?.vacia === true);
        expect(hilos).toHaveLength(lineas.length + vacias.length);
        for (const linea of lineas) {
          const hilo = hilos.find(({ id }) => id === linea.id);
          const [x, y] = hilo?.hacia ?? [];
          expect(hilo?.desde[0]).toBe(linea.columna + CANTO);
          expect(x).toBe(linea.columna + (deCerca(linea) ? NUMERO : 1));
          expect(y).toBeGreaterThan(linea.y);
          expect(y).toBeLessThan(linea.y + 1);
        }
      }),
    );
  });
});

describe('lo que se toca', () => {
  it('cada pieza del motor está dibujada suelta, en su mazo o en el nombre de su columna', () => {
    for (const estado of [tres, juntas, separadas, escena('libre')].flatMap(historia)) {
      const { tablas, renglones, mazos } = dibujar(estado);
      const sueltas = [
        ...tablas.map(({ id }) => id),
        ...renglones.filter(({ entra }) => !entra).map(({ pagina }) => `pagina-${pagina}`),
      ];
      const raices = motor.piezas(estado).filter((id) => !['cuentas', 'la-que-entra'].includes(id));
      const juntas = raices.filter((id) => !sueltas.includes(id));
      const deUnaEnUna = raices.flatMap((id) =>
        juntas.includes(id) ? (motor.examinar(estado, id)?.partes ?? []) : [id],
      );
      expect(deUnaEnUna.toSorted()).toEqual(sueltas.toSorted());
      if (mazos.length > 0) expect(mazos.map(({ id }) => id)).toEqual(juntas);
      for (const { id, lineas } of tablas) {
        expect(lineas.map((linea) => linea.id)).toEqual(motor.examinar(estado, id)?.partes);
      }
    }
  });
});

/** Lo que ha pasado en el último paso, que es lo que se mira de cerca al acabar. */
function ultimosSucesos(configuracion: Configuracion): readonly Suceso[] {
  const penultimo = historia(configuracion).at(-2);
  const accion = penultimo === undefined ? null : motor.siguiente(penultimo);
  return penultimo === undefined || accion === null ? [] : motor.reducir(penultimo, accion).sucesos;
}

describe('lo que está guardado', () => {
  it('con pocas no hay nada, y con muchas cada hoja está en su mazo y cada línea en su hoja', () => {
    const [pocas, muchas] = [enElPaso(tres, -1), enElPaso(separadas, 1)];
    const [linea, tabla, pagina] = [`tabla-0-${Math.floor(X / 512)}`].flatMap((una) => [`${una}/linea-0`, una, `pagina-${X - 344}`]); // prettier-ignore
    const donde = (id = '') => [guardadaEn(id, pocas), guardadaEn(id, muchas)];
    expect(donde(linea)).toEqual([null, tabla]);
    expect(donde(tabla)).toEqual([null, 'piso-0']);
    expect(donde(pagina)).toEqual([null, 'paginas']);
    expect(donde('piso-0')).toEqual([null, null]);
    expect(donde('no-existe')).toEqual([null, null]);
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
        alto: dibujar(final, ultimosSucesos(configuracion)).alto,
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
