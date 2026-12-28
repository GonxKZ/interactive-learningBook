import { fc, test as conPropiedades } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { escenariosDeCoherencia } from '#dominio/laboratorios/lab02/coherencia/escenarios.ts';
import { motorDeCoherencia } from '#dominio/laboratorios/lab02/coherencia/motor.ts';
import { PROTOCOLOS } from '#dominio/laboratorios/lab02/coherencia/tabla.ts';
import type { Configuracion, Estado } from '#dominio/laboratorios/lab02/coherencia/tipos.ts';
import {
  anchoDeHoja,
  aQueNucleo,
  carrilesDe,
  casillasDe,
  contenidoDe,
  engancheDe,
  hiloDe,
  sinUsar,
  tendidosDe,
  vaApilada,
  viajesDe,
} from './geometria.ts';
import { colocar, leerProgramas } from './programas-escritos.ts';

const { iniciar, reducir, siguiente, examinar } = motorDeCoherencia;
const alternativas = motorDeCoherencia.alternativas ?? (() => []);

const escena = (id: string, otra = false): Configuracion => {
  const cual = escenariosDeCoherencia.find((una) => una.id === id);
  const configuracion = otra ? cual?.comparar?.configuracion : cual?.configuracion;
  if (configuracion === undefined) throw new Error(`No está la escena «${id}».`);
  return configuracion;
};

/** Todos los estados de una historia, en orden. `elegir` dice qué hacer cuando hay más de un núcleo listo. */
function historia(
  configuracion: Configuracion,
  elegir: (cuantas: number) => number = () => 0,
): readonly Estado[] {
  const estados = [iniciar(configuracion)];
  for (;;) {
    const estado = estados.at(-1);
    const acciones = estado === undefined ? [] : alternativas(estado);
    const accion = acciones[elegir(acciones.length)];
    if (estado === undefined || accion === undefined) return estados;
    estados.push(reducir(estado, accion).estado);
  }
}
const pasos = (estados: readonly Estado[]): readonly (readonly [Estado, Estado])[] =>
  estados.flatMap((estado, lugar) => {
    const anterior = estados[lugar - 1];
    return anterior === undefined ? [] : [[anterior, estado] as const];
  });
const enCorto = (anterior: Estado, estado: Estado): readonly string[] =>
  viajesDe(anterior, estado).map(({ desde, hacia, que }) => `${desde} > ${hacia}: ${que}`);

describe('las casillas de una línea', () => {
  it('van por el orden de sus bytes y cuentan las que sobran', () => {
    const libre = escena('libre');
    expect(casillasDe(libre, 0).map(({ nombre, sitio }) => [nombre, sitio])).toEqual([
      ['a', 0],
      ['b', 1],
    ]);
    expect(casillasDe(libre, 1)).toEqual([{ variable: 2, sitio: 0, nombre: 'c' }]);
    expect(sinUsar(casillasDe(libre, 0))).toBe(6);
  });

  it('se apilan solo donde no caben a la par', () => {
    expect(vaApilada(escena('libre'))).toBe(false);
    expect(vaApilada(escena('muchos-nucleos'))).toBe(true);
    expect(vaApilada(escena('sin-avisar-a-nadie'))).toBe(false);
    expect(vaApilada(escena('el-que-tiene-el-dato'))).toBe(true);
    expect(vaApilada(colocar(escena('libre'), 'todas'))).toBe(true);
  });

  it('cada casilla deja sitio para el dedo, y manda la línea más llena', () => {
    // Una casilla corta con su número, y las que no usa nadie.
    expect(anchoDeHoja(escena('dos-lectores'))).toBeCloseTo(2.2 + 2.2);
    expect(anchoDeHoja(escena('libre'))).toBeCloseTo(3 * 2.2);
    // Apilada, el nombre no comparte renglón con el número.
    expect(anchoDeHoja(escena('el-que-tiene-el-dato'))).toBeCloseTo(0.6 * 'dato'.length + 0.3 + 2.2);
  });

  it('el contenido se lee con el nombre de cada variable', () => {
    const datos = [
      { valor: 41, version: 1 },
      { valor: 0, version: 0 },
    ];
    expect(contenidoDe(escena('libre'), 0, datos)).toBe('a 41 · b 0');
    expect(contenidoDe(escena('libre'), 0, [])).toBe('a 0 · b 0');
  });
});

describe('los mensajes en el bus', () => {
  it('cada núcleo se engancha por su centro y la memoria, por el de la línea de la que se habla', () => {
    const estado = iniciar(escena('libre'));
    expect([0, 1, 2].map((nucleo) => engancheDe(estado, nucleo, 0))).toEqual([100 / 6, 50, 500 / 6]);
    expect([0, 1].map((linea) => engancheDe(estado, 'memoria', linea))).toEqual([25, 75]);
  });

  it('el hilo va de quien lo manda a todos los que lo oyen', () => {
    const [, estado] = historia(escena('alguien-escribe'));
    const [tendido] = estado === undefined ? [] : tendidosDe(estado);
    expect(tendido).toMatchObject({
      alto: 50,
      sale: 25,
      llegan: [
        { lugar: 1, x: 75 },
        { lugar: 'memoria', x: 50 },
      ],
    });
    expect(tendido === undefined ? '' : hiloDe(tendido)).toBe('M25 0V50M25 50H75M75 50V0M50 50V100');
  });

  it('con directorio hay un carril para los datos y otro por cada copia que hay que invalidar', () => {
    expect(carrilesDe(escena('muchos-nucleos'))).toBe(1);
    expect(carrilesDe(escena('muchos-nucleos', true))).toBe(2);
    expect(carrilesDe({ ...escena('el-que-tiene-el-dato'), protocolo: 'directorio' })).toBe(4);
    expect(carrilesDe({ ...escena('dos-contadores-dos-lineas'), protocolo: 'directorio' })).toBe(2);
  });
});

describe('lo que viaja', () => {
  it('la petición llega a todos, y la línea sale de quien la tiene con lo que lleva dentro', () => {
    const estados = historia(escena('dos-contadores-una-linea'));
    const [, , , , pide, contesta, usa] = estados;
    if (pide === undefined || contesta === undefined || usa === undefined) throw new Error('Faltan pasos.');
    expect(enCorto(pide, contesta)).toEqual([
      'mensaje-3 > nucleo-0/linea-0: GetM',
      'mensaje-3 > memoria/linea-0: GetM',
      'nucleo-0/linea-0 > nucleo-1/linea-0: a 1 · b 0',
    ]);
    expect(viajesDe(pide, contesta).map(({ tramo }) => tramo)).toEqual([
      [0, 0.45],
      [0, 0.45],
      [0.5, 0.95],
    ]);
    // Al llegar, la hoja es una pieza y se mueve ella: no hay que añadir nada.
    expect(viajesDe(contesta, usa)).toEqual([]);
  });

  it('si también va a la memoria, allí llega su contenido', () => {
    const todos = pasos(historia(escena('alguien-escribe'))).flatMap(([antes, luego]) =>
      enCorto(antes, luego),
    );
    expect(todos).toContain('mensaje-8 > memoria/linea-0: a 1');
  });

  it('una línea que se echa sale ella, y a la memoria le llega lo que lleva', () => {
    const echando = leerProgramas(escena('libre'), 'a = 7; echa a');
    if ('error' in echando) throw new Error(echando.error);
    const todos = pasos(historia(echando)).map(([antes, luego]) => enCorto(antes, luego));
    expect(todos.slice(-2)).toEqual([[], ['mensaje-3 > memoria/linea-0: a 7 · b 0']]);
  });

  it('con operaciones enteras se cuenta quién la pide y de dónde viene', () => {
    const [cero, una, dos, tres] = historia(escena('falso-compartir-mesi'));
    if (cero === undefined || una === undefined || dos === undefined || tres === undefined)
      throw new Error('Faltan pasos.');
    expect(enCorto(cero, una)).toEqual([
      'nucleo-0 > memoria/linea-0: GetM',
      'memoria/linea-0 > nucleo-0/linea-0: a 0 · b 0',
    ]);
    expect(enCorto(una, dos)).toEqual([
      'nucleo-1 > nucleo-0/linea-0: GetM',
      'nucleo-0/linea-0 > nucleo-1/linea-0: a 1 · b 0',
    ]);
    expect(enCorto(dos, tres)).toEqual([
      'nucleo-0 > nucleo-1/linea-0: GetM',
      'nucleo-1/linea-0 > nucleo-0/linea-0: a 1 · b 1',
    ]);
  });

  it('con operaciones enteras, leer pone al día la memoria y echar también', () => {
    const leida = leerProgramas(
      { ...escena('libre'), protocolo: 'mesi', ritmo: 'operacion' },
      'a = 7; echa a\nr = a',
    );
    if ('error' in leida) throw new Error(leida.error);
    const enOrden = pasos(historia({ ...leida, turnos: [0, 1, 0] })).map(([antes, luego]) =>
      enCorto(antes, luego),
    );
    expect(enOrden[1]).toEqual([
      'nucleo-1 > nucleo-0/linea-0: GetS',
      'nucleo-0/linea-0 > nucleo-1/linea-0: a 7 · b 0',
      'nucleo-0/linea-0 > memoria/linea-0: a 7 · b 0',
    ]);
    const seguida = pasos(historia({ ...leida, turnos: [0, 0, 1] })).map(([antes, luego]) =>
      enCorto(antes, luego),
    );
    expect(seguida[1]).toEqual(['nucleo-0/linea-0 > memoria/linea-0: a 7 · b 0']);
  });
});

const configuraciones = fc
  .record({
    protocolo: fc.constantFrom(...PROTOCOLOS),
    colocacion: fc.constantFrom('dos-y-una', 'todas', 'ninguna'),
    ritmo: fc.constantFrom('mensaje' as const, 'operacion' as const),
    renglones: fc.array(
      fc.array(
        fc.constantFrom('a = 5', 'b = 9', 'r = a', 'r = b', 'r = c', 'a++', 'c++', 'echa a', 'echa c'),
        {
          minLength: 1,
          maxLength: 4,
        },
      ),
      { minLength: 1, maxLength: 4 },
    ),
  })
  .map(({ protocolo, colocacion, ritmo, renglones }) => {
    const base = colocar({ ...escena('libre'), protocolo, ritmo }, colocacion);
    const leida = leerProgramas(base, renglones.map((pasosDeUno) => pasosDeUno.join(';')).join('\n'));
    if ('error' in leida) throw new Error(leida.error);
    return leida;
  });

describe('en cualquier historia', () => {
  conPropiedades.prop([configuraciones, fc.infiniteStream(fc.nat(3))])(
    'hay sitio para todos los mensajes, y lo que viaja sale de una pieza que estaba y llega a una que está',
    (configuracion, dados) => {
      const estados = historia(configuracion, (cuantas) => Number(dados.next().value) % Math.max(1, cuantas));
      for (const estado of estados) {
        expect(estado.sistema.mensajes.length).toBeLessThanOrEqual(carrilesDe(configuracion));
        for (const { alto, sale, llegan } of tendidosDe(estado)) {
          for (const donde of [alto, sale, ...llegan.map(({ x }) => x)]) {
            expect(donde).toBeGreaterThan(0);
            expect(donde).toBeLessThan(100);
          }
        }
      }
      for (const [antes, luego] of pasos(estados)) {
        for (const { desde, hacia, que } of viajesDe(antes, luego)) {
          expect(examinar(antes, desde), `${desde} en ${que}`).not.toBeNull();
          expect(examinar(luego, hacia), `${hacia} en ${que}`).not.toBeNull();
          expect(que).not.toBe('');
        }
        // Cada vez que la línea cambia de sitio, se la ve viajar.
        const cuentas = (cual: 'entreCaches' | 'deLaMemoria'): number =>
          luego.sistema.cuentas[cual] - antes.sistema.cuentas[cual];
        const llegadas = viajesDe(antes, luego).filter(({ hacia }) => /^nucleo-\d\/linea/u.test(hacia));
        const conLinea = llegadas.filter(({ que }) => /\d/u.test(que));
        expect(conLinea).toHaveLength(cuentas('entreCaches') + cuentas('deLaMemoria'));
      }
    },
  );

  it('un mensaje sin línea no lleva hoja a ningún núcleo', () => {
    const [, estado] = historia(escena('alguien-escribe'));
    expect(estado?.sistema.mensajes.map(aQueNucleo)).toEqual([null]);
    expect(siguiente(iniciar(escena('libre')))).not.toBeNull();
  });
});
