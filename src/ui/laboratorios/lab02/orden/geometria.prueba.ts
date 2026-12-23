import { fc, test as conPropiedades } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { escenariosDeOrden } from '#dominio/laboratorios/lab02/orden/escenarios.ts';
import { finalesImaginables } from '#dominio/laboratorios/lab02/orden/modelo.ts';
import { motorDeOrden } from '#dominio/laboratorios/lab02/orden/motor.ts';
import type { Accion, Configuracion, Estado } from '#dominio/laboratorios/lab02/orden/tipos.ts';
import {
  clavadaEnLaCache,
  clavadaEnLaMemoria,
  estaParado,
  finalDeLaRonda,
  idDeEscritura,
  lasQueNoHaVisto,
  lugarDelRegistro,
  puestoDe,
  puestosDe,
  registroAlLado,
  tableroDe,
  viajesDe,
} from './geometria.ts';
import { leerProgramas } from './programas-escritos.ts';

const { iniciar, reducir, siguiente, examinar } = motorDeOrden;
const alternativas = motorDeOrden.alternativas ?? (() => []);

const escena = (id: string, otra = false): Configuracion => {
  const cual = escenariosDeOrden.find((una) => una.id === id);
  const configuracion = otra ? cual?.comparar?.configuracion : cual?.configuracion;
  if (configuracion === undefined) throw new Error(`No está la escena «${id}».`);
  return configuracion;
};
const escrita = (programas: string, cambios: Partial<Configuracion> = {}): Configuracion => {
  const leida = leerProgramas({ ...escena('libre'), ...cambios }, programas);
  if ('error' in leida) throw new Error(leida.error);
  return leida;
};

/** El estado al que se llega con unas acciones: `a0` avanza el núcleo 0 y `s0` saca una escritura de su búfer. */
const tras = (configuracion: Configuracion, movimientos: string): readonly Estado[] =>
  movimientos
    .split(' ')
    .filter((uno) => uno !== '')
    .reduce<readonly Estado[]>(
      (estados, uno) => {
        const accion: Accion = {
          tipo: uno.startsWith('a') ? 'ejecutar' : 'vaciar',
          nucleo: Number(uno.slice(1)),
        };
        const ultimo = estados.at(-1);
        return ultimo === undefined ? estados : [...estados, reducir(ultimo, accion).estado];
      },
      [iniciar(configuracion)],
    );
const ultimosDos = (estados: readonly Estado[]): readonly [Estado, Estado] => {
  const [antes, luego] = estados.slice(-2);
  if (antes === undefined || luego === undefined) throw new Error('Faltan pasos.');
  return [antes, luego];
};
const enCorto = (configuracion: Configuracion, movimientos: string): readonly string[] =>
  viajesDe(...ultimosDos(tras(configuracion, movimientos))).map(
    ({ desde, hacia, que }) => `${desde} > ${hacia}: ${que}`,
  );

describe('los núcleos', () => {
  it('cada búfer tiene un sitio por cada escritura del programa que más escribe', () => {
    expect(puestosDe(escena('los-dos-ven-cero'))).toBe(1);
    expect(puestosDe(escena('avisar-con-una-bandera'))).toBe(2);
    // Un `xchg` no pasa por el búfer.
    expect(puestosDe(escena('sb-con-valla', true))).toBe(1);
  });

  it('un registro va con la última instrucción que lo llena', () => {
    const [programa = []] = escrita('r1 = x; y = 1; r1 = y; r2 = x\ny = 2').programas;
    expect(programa.map((_, sitio) => registroAlLado(programa, sitio))).toEqual([null, null, 'r1', 'r2']);
    expect(lugarDelRegistro(programa, 'r2')).toBe(1);
  });

  it('una barrera está parada mientras quede algo en el búfer', () => {
    const [, con, sin] = tras(escena('con-una-barrera'), 'a0 s0');
    expect(con === undefined ? null : [estaParado(con, 0), estaParado(con, 1)]).toEqual([true, false]);
    expect(sin === undefined ? null : estaParado(sin, 0)).toBe(false);
  });

  it('se sabe qué escrituras estaban hechas y no se han visto', () => {
    const [antes, luego] = ultimosDos(tras(escena('los-dos-ven-cero'), 'a0 a1 a1'));
    expect(lasQueNoHaVisto(antes, luego)).toEqual(['escritura-0-0']);
    expect(lasQueNoHaVisto(null, luego)).toEqual([]);
    const [previo, propio] = ultimosDos(tras(escena('los-dos-ven-cero'), 'a0 a0'));
    expect(lasQueNoHaVisto(previo, propio)).toEqual([]);
  });
});

describe('dónde está cada escritura', () => {
  it('sin cachés, en la memoria; con ellas, en la caché que tiene la línea', () => {
    const [, sinCaches] = ultimosDos(tras(escena('los-dos-ven-cero'), 'a0 s0'));
    expect(clavadaEnLaMemoria(sinCaches, 0)).toMatchObject({ nucleo: 0, valor: 1 });
    expect(clavadaEnLaCache(sinCaches, 0, 0)).toBeNull();
    const [, conCaches] = ultimosDos(tras(escena('coherente-y-aun-asi'), 'a0 s0'));
    expect(clavadaEnLaMemoria(conCaches, 0)).toBeNull();
    expect(clavadaEnLaCache(conCaches, 0, 0)).toMatchObject({ nucleo: 0, valor: 1 });
    expect(clavadaEnLaCache(conCaches, 1, 0)).toBeNull();
  });
});

describe('el tablero', () => {
  it('sale lo más cuadrado posible', () => {
    const tamano = (configuracion: Configuracion): string => {
      const { filas, columnas } = tableroDe(configuracion);
      return `${filas.length} × ${columnas.length}`;
    };
    expect(tamano(escena('los-dos-ven-cero'))).toBe('2 × 2');
    expect(tamano(escena('cuatro-que-no-se-ponen-de-acuerdo'))).toBe('4 × 4');
    expect(tamano(escena('libre'))).toBe('3 × 4');
    expect(tamano(escrita('r1=x;r2=y;r3=x;r4=y\nx=1;r5=y;r6=x\ny=1;r7=x;r8=y'))).toBe('16 × 16');
    expect(tamano(escrita('r1 = x'))).toBe('1 × 1');
  });

  it('dice en qué puesto se consiguió cada final', () => {
    const [, luego] = ultimosDos(tras(escena('los-dos-ven-cero'), 'a0 a0 a1 a1 s0 s1'));
    expect(finalDeLaRonda(luego)).toEqual([0, 0]);
    expect(puestoDe(luego, [0, 0])).toBe(1);
    expect(puestoDe(luego, [1, 1])).toBe(0);
  });
});

describe('lo que viaja', () => {
  const banderas = escena('los-dos-ven-cero');
  const aLaVista = escena('coherente-y-aun-asi');

  it('una escritura sale de su línea y cae en su búfer; al salir de él se mueve ella', () => {
    expect(enCorto(banderas, 'a0')).toEqual(['nucleo-0/programa/0 > escritura-0-0: x = 1']);
    expect(enCorto(banderas, 'a0 s0')).toEqual([]);
  });

  it('una lectura viene de la memoria, o del propio búfer si la escritura sigue en él', () => {
    expect(enCorto(banderas, 'a0 a0')).toEqual(['memoria/y > nucleo-0/r1: 0']);
    expect(enCorto(escena('libre'), 'a0 a0')).toEqual(['escritura-0-0 > nucleo-0/r1: 1']);
  });

  it('con cachés, la línea llega primero a la suya', () => {
    expect(enCorto(aLaVista, 'a0 a0')).toEqual([
      'memoria/y > nucleo-0/cache/y: y 0',
      'nucleo-0/cache/y > nucleo-0/r1: 0',
    ]);
    expect(enCorto(aLaVista, 'a0 s0')).toEqual(['memoria/x > nucleo-0/cache/x: x 0']);
    // La tiene el 0 en M, y es él quien la manda.
    expect(enCorto(aLaVista, 'a0 s0 a1 a1')).toEqual([
      'nucleo-0/cache/x > nucleo-1/cache/x: x 1',
      'nucleo-1/cache/x > nucleo-1/r2: 1',
    ]);
  });

  it('un `xchg` recoge lo que había y deja lo suyo', () => {
    expect(enCorto(escrita('r1 = xchg(x, 2)\nx = 1'), 'a1 s1 a0').slice(0, 2)).toEqual([
      'memoria/x > nucleo-0/r1: 1',
      'nucleo-0/programa/0 > escritura-0-0: x = 2',
    ]);
    expect(enCorto(escena('sb-con-valla'), 'a0')).toEqual(['nucleo-0/programa/0 > escritura-0-0: x = 1']);
  });

  it('al acabar la ronda, los registros y lo que queda en la memoria van a su hueco', () => {
    const viajes = enCorto(escena('libre'), 'a0 a0 a0 s0 a1 a1 s1 s1');
    expect(viajes).toEqual([
      'nucleo-0/r1 > finales/1-0-2: 1',
      'nucleo-0/r2 > finales/1-0-2: 0',
      'memoria/x > finales/1-0-2: 2',
    ]);
  });

  it('entre una ronda y la siguiente no viaja nada', () => {
    const estado = tras(banderas, 'a0').at(-1);
    if (estado === undefined) throw new Error('Faltan pasos.');
    const nueva = reducir(estado, { tipo: 'otra-ronda' }).estado;
    expect(viajesDe(estado, nueva)).toEqual([]);
    expect(lasQueNoHaVisto(estado, nueva)).toEqual([]);
  });
});

const configuraciones = fc
  .record({
    modelo: fc.constantFrom('tso' as const, 'sc' as const),
    conCaches: fc.boolean(),
    renglones: fc.array(
      fc.array(
        fc.constantFrom(
          'x = 1',
          'y = 1',
          'x = 2',
          'LEE x',
          'LEE y',
          'mfence',
          'xchg(y, 2)',
          'LEE xchg(x, 1)',
        ),
        {
          minLength: 1,
          maxLength: 3,
        },
      ),
      { minLength: 1, maxLength: 3 },
    ),
  })
  .map(({ renglones, ...cambios }) => {
    let registro = 0;
    const escrito = renglones
      .map((unos) => unos.map((uno) => uno.replace('LEE', () => `r${registro++} =`)).join(';'))
      .join('\n');
    return leerProgramas({ ...escena('libre'), ...cambios }, escrito);
  })
  .filter((leida): leida is Configuracion => !('error' in leida));

describe('en cualquier historia', () => {
  conPropiedades.prop([configuraciones, fc.infiniteStream(fc.nat(5))])(
    'lo que viaja sale de una pieza que estaba y llega a una que está, y cada escritura está en un solo sitio',
    (configuracion, dados) => {
      const { filas } = tableroDe(configuracion);
      expect(filas.flatMap(({ huecos }) => huecos)).toEqual(finalesImaginables(configuracion));
      const elegir = (estado: Estado): Accion | null =>
        alternativas(estado)[Number(dados.next().value) % Math.max(1, alternativas(estado).length)] ??
        siguiente(estado);
      let antes = iniciar(configuracion);
      for (let accion = elegir(antes); accion !== null; accion = elegir(antes)) {
        const luego = reducir(antes, accion).estado;
        for (const { desde, hacia, que, tramo } of viajesDe(antes, luego)) {
          expect(examinar(antes, desde), `${desde} en ${que}`).not.toBeNull();
          expect(examinar(luego, hacia), `${hacia} en ${que}`).not.toBeNull();
          expect((tramo?.[0] ?? 0) < (tramo?.[1] ?? 1)).toBe(true);
        }
        for (const id of lasQueNoHaVisto(antes, luego)) expect(examinar(luego, id)?.padre).toMatch(/bufer$/u);
        const puestas = [
          ...luego.maquina.nucleos.flatMap(({ bufer }) => bufer),
          ...configuracion.variables.flatMap((_, variable) => {
            const enCache = configuracion.programas.map((__, nucleo) =>
              clavadaEnLaCache(luego, nucleo, variable),
            );
            return [clavadaEnLaMemoria(luego, variable), ...enCache].filter((una) => una !== null);
          }),
        ].map(idDeEscritura);
        expect(new Set(puestas).size).toBe(puestas.length);
        const deVerdad = configuracion.programas.flatMap((programa, nucleo) =>
          programa.flatMap((_, sitio) => {
            const id = `escritura-${nucleo}-${sitio}`;
            return examinar(luego, id) === null ? [] : [id];
          }),
        );
        expect([...puestas].sort((a, b) => a.localeCompare(b))).toEqual(deVerdad);
        for (const { length } of luego.maquina.nucleos.map(({ bufer }) => bufer))
          expect(length).toBeLessThanOrEqual(puestosDe(configuracion));
        antes = luego;
      }
      expect(finalDeLaRonda(antes)).not.toBeNull();
    },
  );
});
