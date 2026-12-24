import { describe, expect, it } from 'vitest';
import {
  elAtajo,
  elDatoAunNoEsta,
  elSaltoQueVaciaLaTuberia,
} from '#dominio/laboratorios/lab02/canal/escenarios.ts';
import { motorDeCanal } from '#dominio/laboratorios/lab02/canal/motor.ts';
import { ETAPAS } from '#dominio/laboratorios/lab02/canal/tipos.ts';
import type { EstadoDeCanal, Etapa } from '#dominio/laboratorios/lab02/canal/tipos.ts';
import {
  ALTO,
  ALTO_DEL_CAUCE,
  apunteDe,
  cable,
  cintaDe,
  guardaDe,
  huellas,
  lazo,
  pendientesDe,
} from './geometria.ts';
import { viajes } from './viajes.ts';

type Escena = typeof elAtajo;

function enElCiclo({ configuracion }: Escena, ciclo: number): EstadoDeCanal {
  let estado = motorDeCanal.iniciar(configuracion);
  while (estado.ciclo < ciclo) estado = motorDeCanal.reducir(estado, { tipo: 'ciclo' }).estado;
  return estado;
}

const apunteEn = (estado: EstadoDeCanal, etapa: Etapa) => {
  const ocupante = estado.etapas[etapa];
  if (ocupante?.tipo !== 'instruccion') throw new Error(`En ${etapa} no hay ninguna instrucción`);
  return apunteDe(estado, etapa, ocupante);
};

describe('lo que se lee en cada instrucción', () => {
  it('va de la dirección que se busca a los registros que se leen y a lo que sale', () => {
    // li t0, 7 · li t1, 5 · add t2, t0, t1 · add t3, t2, t0 · sub t4, t3, t1
    const estado = enElCiclo(elAtajo, 5);
    expect(apunteEn(estado, 'if')).toEqual({ clase: 'busca', direccion: '0x1010' });
    expect(apunteEn(estado, 'id')).toEqual({ clase: 'lee', registros: ['t2', 't0'] });
    expect(apunteEn(estado, 'ex')).toMatchObject({
      clase: 'lleva',
      operandos: [
        { pieza: 'inst-3/a', registro: 't0', usado: '7', tachado: '0', origen: 'mem-wb' },
        { pieza: 'inst-3/b', registro: 't1', usado: '5', tachado: '0', origen: 'ex-mem' },
      ],
      resultado: { pieza: 'inst-3/resultado', rotulo: 't2', valor: '12' },
    });
  });

  it('la que espera dice a qué registro y a quién', () => {
    expect(apunteEn(enElCiclo(elDatoAunNoEsta, 5), 'id')).toEqual({ clase: 'espera', registro: 't1', a: 2 });
  });

  it('un salto dice adónde va', () => {
    expect(apunteEn(enElCiclo(elSaltoQueVaciaLaTuberia, 5), 'ex')).toMatchObject({
      resultado: { rotulo: '', valor: '0x1014' },
    });
  });
});

describe('la huella', () => {
  it('no hay ninguna hasta el segundo ciclo, y solo guarda los ciclos que se le piden', () => {
    expect(huellas(enElCiclo(elAtajo, 1), 8)).toEqual([]);
    expect(huellas(enElCiclo(elAtajo, 9), 3).map(({ ciclo }) => ciclo)).toEqual([6, 7, 8]);
  });

  it('un hueco baja una etapa por ciclo', () => {
    const vistas = huellas(enElCiclo(elDatoAunNoEsta, 8), 8);
    const donde = vistas.flatMap(({ ciclo, etapas }) =>
      ETAPAS.filter((etapa) => {
        const una = etapas[etapa];
        return una.clase === 'burbuja' && una.numero === 1;
      }).map((etapa) => [ciclo, etapa]),
    );
    expect(donde).toEqual([
      [5, 'ex'],
      [6, 'mem'],
      [7, 'wb'],
    ]);
  });
});

describe('la cinta de lo que ha salido', () => {
  it('lleva lo que ha pasado por WB en el orden en que pasó, con lo último delante', () => {
    // La 1 y la 2 terminan en los ciclos 5 y 6, y detrás pasan los dos huecos que abrió la 3.
    expect(cintaDe(enElCiclo(elDatoAunNoEsta, 5))).toEqual([]);
    expect(cintaDe(enElCiclo(elDatoAunNoEsta, 9))).toEqual([
      { clase: 'burbuja', numero: 2, causa: 'datos' },
      { clase: 'burbuja', numero: 1, causa: 'datos' },
      { clase: 'instruccion', id: 2, tirada: false },
      { clase: 'instruccion', id: 1, tirada: false },
    ]);
  });

  it('las que se tiran salen tachadas', () => {
    const cinta = cintaDe(enElCiclo(elSaltoQueVaciaLaTuberia, 6));
    expect(cinta.filter((sello) => sello.clase === 'instruccion' && sello.tirada)).toHaveLength(2);
  });
});

describe('los cables', () => {
  it('un atajo sale de su compuerta y sube hasta la ALU', () => {
    const [compuerta, llega] = [
      3 * (ALTO.etapa + ALTO.compuerta) - ALTO.compuerta / 2,
      2 * (ALTO.etapa + ALTO.compuerta),
    ];
    const [, desde, hasta] = /^M0 ([\d.]+)C.* 0 ([\d.]+)$/u.exec(cable('ex-mem', 'ex')) ?? [];
    expect(Number(desde)).toBe(compuerta);
    expect(Number(hasta)).toBeGreaterThan(llega);
    expect(Number(hasta)).toBeLessThan(llega + ALTO.etapa);
  });

  it('ninguno se sale del cauce, y no hay dos iguales', () => {
    const todos = (['ex-mem', 'mem-wb', 'wb'] as const).flatMap((sale) =>
      (['id', 'ex'] as const).map((llega) => cable(sale, llega)),
    );
    expect(new Set(todos).size).toBe(6);
    for (const camino of [...todos, lazo('id', 'wb')])
      for (const [, , alto] of camino.matchAll(/(-?[\d.]+) (-?[\d.]+)/gu)) {
        expect(Number(alto)).toBeGreaterThanOrEqual(0);
        expect(Number(alto)).toBeLessThanOrEqual(ALTO_DEL_CAUCE);
      }
  });
});

describe('lo que viaja', () => {
  it('la suma recibe por los atajos lo que calculan las dos de delante', () => {
    const [anterior, estado] = [enElCiclo(elAtajo, 4), enElCiclo(elAtajo, 5)];
    const { sucesos } = motorDeCanal.reducir(anterior, { tipo: 'ciclo' });
    expect(viajes({ sucesos, anterior, estado })).toMatchObject([
      { desde: 'adelantamiento', hacia: 'inst-3/a', que: '7' },
      { desde: 'adelantamiento', hacia: 'inst-3/b', que: '5' },
      { desde: 'inst-1/resultado', hacia: 'reg-x-5', que: '7' },
    ]);
  });

  it('el salto le dice a IF adónde ir', () => {
    const [anterior, estado] = [
      enElCiclo(elSaltoQueVaciaLaTuberia, 5),
      enElCiclo(elSaltoQueVaciaLaTuberia, 6),
    ];
    const { sucesos } = motorDeCanal.reducir(anterior, { tipo: 'ciclo' });
    expect(viajes({ sucesos, anterior, estado })).toContainEqual({
      desde: 'inst-3/resultado',
      hacia: 'etapa-if',
      que: '0x1014',
    });
  });

  it('en un salto de muchos ciclos no viaja nada', () => {
    const anterior = enElCiclo(elAtajo, 4);
    const { sucesos, estado } = motorDeCanal.reducir(anterior, { tipo: 'ejecutar-todo' });
    expect(viajes({ sucesos, anterior, estado })).toEqual([]);
  });
});

describe('las compuertas y los registros', () => {
  it('cada compuerta guarda lo que usa la etapa de debajo', () => {
    const estado = enElCiclo(elAtajo, 5);
    expect(guardaDe(estado, 'id')).toMatch(/^0x[\da-f]+$/u);
    expect(guardaDe(estado, 'ex')).toBe('0 · 0');
    expect(guardaDe(estado, 'mem')).toBe('5');
    expect(guardaDe(estado, 'wb')).toBe('7');
  });

  it('un registro dice quién lo va a escribir', () => {
    const estado = enElCiclo(elAtajo, 5);
    expect(pendientesDe(estado, { banco: 'x', numero: 7 })).toEqual([3]);
    expect(pendientesDe(estado, { banco: 'x', numero: 5 })).toEqual([]);
  });
});
