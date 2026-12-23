import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { trozosDe } from '#dominio/laboratorios/lab04/asignadores/asignadores.ts';
import { mesaDeAsignadores } from '#dominio/laboratorios/lab04/asignadores/mesa.ts';
import type {
  AccionDeAsignadores,
  ConfiguracionDeAsignadores,
  EstadoDeAsignadores,
  Puesto,
} from '#dominio/laboratorios/lab04/asignadores/motor.ts';
import { examinarPieza } from '#dominio/laboratorios/lab04/asignadores/piezas.ts';
import {
  cuentasDe,
  enCorto,
  escribirOrden,
  fallosDe,
  finDe,
  largoDeLaTira,
  loQueMira,
  marchaDe,
  materiales,
  mayorHueco,
  noCupo,
  nombresEnLaTira,
  notaDeHueco,
  porLiberar,
  porPaginas,
  siguientesDe,
} from './geometria.ts';

const { motor, escenarios } = mesaDeAsignadores;
const AVANZA: AccionDeAsignadores = { tipo: 'avanzar' };

function configuracionDe(escena: string, segunda = false): ConfiguracionDeAsignadores {
  const una = escenarios.find(({ id }) => id === escena);
  const configuracion = segunda ? una?.comparar?.configuracion : una?.configuracion;
  if (configuracion === undefined) throw new Error(`no hay ninguna escena «${escena}»`);
  return configuracion;
}

const tras = (escena: string, pasos: number, segunda = false): EstadoDeAsignadores =>
  Array.from({ length: pasos }).reduce<EstadoDeAsignadores>(
    (estado) => motor.reducir(estado, AVANZA).estado,
    motor.iniciar(configuracionDe(escena, segunda)),
  );

function primero({ puestos: [uno] }: EstadoDeAsignadores): Puesto {
  if (uno === undefined) throw new Error('no hay ningún asignador');
  return uno;
}

describe('la tira', () => {
  it('mide lo que el terreno, y en glibc, lo que vaya a hacer falta', () => {
    expect(largoDeLaTira(configuracionDe('todo-se-devuelve-junto'))).toBe(1024);
    expect(largoDeLaTira(configuracionDe('realloc-mueve-el-bloque'))).toBe(1024);
    expect(largoDeLaTira(configuracionDe('dos-veces-el-mismo'))).toBe(576 * 1024);
  });

  it('en las escenas de glibc cabe todo lo que se pide', () => {
    for (const { configuracion, comparar, horizonte } of escenarios) {
      for (const suya of [configuracion, ...(comparar ? [comparar.configuracion] : [])]) {
        if (suya.asignadores[0].clase !== 'glibc') continue;
        let estado = motor.iniciar(suya);
        for (let paso = 0; paso < horizonte; paso += 1) {
          const { asignador } = primero(estado);
          const lleno = asignador.clase === 'glibc' ? asignador.cima.desde : 0;
          expect(lleno).toBeLessThanOrEqual(largoDeLaTira(suya));
          estado = motor.reducir(estado, AVANZA).estado;
        }
      }
    }
  });

  it('pinta cada parte de un bloque donde está y con su alto', () => {
    const bloque = { clase: 'bloque', id: 'a', desde: 8, bytes: 112, cabecera: 8, pedidos: 100 } as const;
    expect(materiales([{ clase: 'gestion', uso: 'borde', desde: 0, bytes: 8 }, bloque], 1000)).toEqual({
      gestion: 'M0 18H8V24H0Z',
      cabecera: 'M8 0H16V24H8Z',
      datos: 'M16 0H116V24H16Z',
      sobra: 'M116 12H120V24H116Z',
      muerto: '',
      cortes: 'M8 0V24',
    });
  });

  it('un bloque diminuto se ve, y lo que no cabe no se pinta', () => {
    const uno = { clase: 'bloque', id: 'z', bytes: 480, cabecera: 8, pedidos: 472 } as const;
    expect(materiales([{ ...uno, desde: 0 }], 1e6).datos).toBe('M8 0H6008V24H8Z');
    expect(materiales([{ ...uno, desde: 2000 }], 1000)).toEqual(materiales([], 1000));
    expect(materiales([{ ...uno, desde: 900 }], 1000).datos).toBe('M908 0H1000V24H908Z');
  });

  it('solo lleva escritos los nombres que caben', () => {
    const { asignador } = primero(tras('todo-se-devuelve-junto', 4));
    expect(nombresEnLaTira(trozosDe(asignador), 1024).map(({ id, vivo }) => [id, vivo])).toEqual([
      ['a', true],
      ['b', false],
      ['c', true],
    ]);
    expect(nombresEnLaTira(trozosDe(asignador), 1e5)).toEqual([]);
  });

  it('señala el hueco que se mira y el mayor que se puede usar', () => {
    const inicial = tras('un-hueco-que-no-sirve', 0);
    expect(loQueMira(primero(inicial))).toBeNull();
    let estado = inicial;
    while (loQueMira(primero(estado)) === null) estado = motor.reducir(estado, AVANZA).estado;
    expect(loQueMira(primero(estado))).toMatchObject({ bytes: 128, necesita: 320 });
    expect(mayorHueco(primero(estado))).toMatchObject({ clase: 'hueco', bytes: 128 });
    expect(mayorHueco(primero(tras('un-hueco-que-no-sirve', 0)))).toBeNull();
  });

  it('dice por qué no cupo', () => {
    const final = primero(tras('un-hueco-que-no-sirve', 14));
    expect(noCupo(final)).toMatchObject({ id: 'h', necesita: 320 });
    expect(noCupo(primero(tras('un-hueco-que-no-sirve', 0)))).toBeNull();
  });
});

describe('las cuentas', () => {
  it('las cuatro primeras suman el terreno, hagas lo que hagas', () => {
    const accion: fc.Arbitrary<AccionDeAsignadores> = fc.oneof(
      fc.constant(AVANZA),
      fc.record({ tipo: fc.constant('pedir' as const), bytes: fc.integer({ min: 1, max: 2048 }) }),
      fc.constant({ tipo: 'liberar-todo' as const }),
    );
    fc.assert(
      fc.property(fc.array(accion, { maxLength: 12 }), (acciones) => {
        const estado = acciones.reduce(
          (antes, una) => motor.reducir(antes, una).estado,
          motor.iniciar(configuracionDe('libre')),
        );
        for (const puesto of estado.puestos) {
          const suma = cuentasDe(puesto)
            .slice(0, 4)
            .reduce((total, { cuanto }) => total + Number(cuanto), 0);
          expect(suma).toBe(finDe(puesto.asignador));
        }
      }),
      { numRuns: 40 },
    );
  });

  it('cada asignador enseña además lo suyo', () => {
    const suyas = (escena: string, pasos = 3) =>
      cuentasDe(primero(tras(escena, pasos)))
        .slice(4)
        .map(({ que }) => que);
    expect(suyas('todo-se-devuelve-junto')).toEqual(['cabe hasta', 'ha llegado a']);
    expect(suyas('objetos-que-se-repiten')).toEqual(['cabe hasta', 'construidos']);
    expect(suyas('un-hueco-que-no-sirve')).toEqual(['cabe hasta', 'huecos mirados']);
    expect(suyas('dos-veces-el-mismo')).toEqual(['memoria física', 'llamadas', 'huecos mirados']);
  });

  it('un tamaño grande va en su unidad', () => {
    expect([0, 1024, 9999, 10_240, 851_968].map(enCorto)).toEqual(['0', '1024', '9999', '10 KiB', '832 KiB']);
  });
});

describe('los recortes', () => {
  it('cada hueco de una lista lleva al siguiente, y el último a ninguno', () => {
    for (const { id, horizonte } of escenarios) {
      const { puestos } = tras(id, Math.min(horizonte, 12));
      for (const { asignador } of puestos) {
        const huecos = new Set(
          trozosDe(asignador).flatMap((trozo) => (trozo.clase === 'hueco' ? [trozo.desde] : [])),
        );
        for (const [desde, hacia] of siguientesDe(asignador)) {
          expect(huecos).toContain(desde);
          expect(huecos).toContain(hacia);
        }
      }
    }
  });

  it('el enlace que se escribe es el mismo que declara el motor', () => {
    const estado = tras('libre', 6);
    const [, pool] = estado.puestos;
    if (pool === undefined) throw new Error('falta el pool');
    const siguientes = siguientesDe(pool.asignador);
    const [desde, hacia] = [...siguientes][0] ?? [];
    expect(examinarPieza(estado, `pool/hueco/${desde}`)?.relaciones).toMatchObject([
      { tipo: 'apunta', hacia: `pool/hueco/${hacia}` },
    ]);
    expect(notaDeHueco(pool.asignador, { desde: desde ?? -1, bytes: 128 }, siguientes)).toBe(`→ ${hacia}`);
  });

  it('en las parejas, cada hueco dice dónde está la suya', () => {
    const { asignador } = primero(tras('mitades-y-mas-mitades', 0));
    const nota = (desde: number, bytes: number) => notaDeHueco(asignador, { desde, bytes }, new Map());
    expect([nota(256, 256), nota(128, 128), nota(0, 1024)]).toEqual(['pareja en 0', 'pareja en 0', null]);
  });

  it('en un slab van por páginas y en los demás, seguidos', () => {
    const { asignador } = primero(tras('un-solo-objeto-la-retiene', 0));
    const paginas = porPaginas(asignador);
    expect(paginas).toHaveLength(4);
    expect(paginas.flat()).toEqual(trozosDe(asignador));
    expect(porPaginas(primero(tras('todo-se-devuelve-junto', 3)).asignador)).toHaveLength(1);
  });
});

describe('el programa', () => {
  it('se escribe como en C', () => {
    expect(
      [
        { tipo: 'pedir', id: 'a', bytes: 100 } as const,
        { tipo: 'liberar', id: 'a' } as const,
        { tipo: 'cambiar', id: 'v', bytes: 200 } as const,
        { tipo: 'liberar-todo' } as const,
        { tipo: 'devolver-paginas' } as const,
      ].map(escribirOrden),
    ).toEqual(['a = malloc(100)', 'free(a)', 'v = realloc(v, 200)', 'libera todo', 'malloc_trim(0)']);
  });

  it('distingue la orden que se está atendiendo de la última que se ha atendido', () => {
    const marchas = (pasos: number) => {
      const estado = tras('un-hueco-que-no-sirve', pasos);
      return estado.ordenes.slice(6, 9).map((_, lugar) => marchaDe(estado, lugar + 6));
    };
    expect(marchas(0)).toEqual(['ultima', 'pendiente', 'pendiente']);
    expect(marchas(1)).toEqual(['hecha', 'en-marcha', 'pendiente']);
  });

  it('cuenta en cuántos asignadores no ha cabido', () => {
    const estado = tras('compilar-un-archivo', 32);
    const fallos = estado.ordenes.map((orden) => fallosDe(estado, orden));
    expect(Math.max(...fallos)).toBeGreaterThan(0);
    expect(fallos.reduce((suma, uno) => suma + uno, 0)).toBe(
      estado.puestos.reduce((suma, { sinAtender }) => suma + sinAtender.length, 0),
    );
  });

  it('se libera el que se está mirando y, si no, el más antiguo', () => {
    const estado = tras('libre', 3);
    expect(porLiberar(estado, 'b')).toBe('b');
    expect(porLiberar(estado, 'x')).toBe('a');
    expect(porLiberar(estado, null)).toBe('a');
    expect(porLiberar(tras('libre', 0), null)).toBeNull();
  });
});
