import { describe, expect, it } from 'vitest';
import { mesaDePlanificabilidad } from './instrumento.ts';
import type { Pedida } from './cuentas.ts';
import type { Estado, Regla } from './simulacion.ts';

const { motor } = mesaDePlanificabilidad;
const una = (nombre: string, computo: number, periodo: number): Pedida => ({ nombre, computo, periodo });
const DOS = [una('A', 2, 5), una('B', 4, 7)];
const TRES = [una('motor', 1, 5), una('sensor', 2, 7), una('pantalla', 20, 40)];

function tras(regla: Regla, tareas: readonly Pedida[], pasos: number): Estado {
  let estado = motor.iniciar({ regla, tareas });
  for (let i = 0; i < pasos; i += 1) estado = motor.reducir(estado, { tipo: 'seguir' }).estado;
  return estado;
}
const leer = (estado: Estado, id: string) => {
  const pieza = motor.examinar(estado, id);
  return pieza === null ? null : [pieza.nombre, pieza.valor, pieza.explicacion];
};
const explicar = (estado: Estado, id: string) => motor.examinar(estado, id)?.explicacion;

describe('un trabajo', () => {
  it('el que acaba dice cuánto ha tardado y a quién ha esperado', () => {
    const edf = tras('edf', DOS, 5);
    expect(leer(edf, 'tarea-1/trabajo-2')).toEqual([
      'Trabajo 2 de «A»',
      'acabó en el 8',
      'Llegó en el 5 y tenía hasta el 10. Acabó a los 3 ms de llegar. De todo ese tiempo, 1 ms los pasó esperando.',
    ]);
    expect(motor.examinar(edf, 'tarea-1/trabajo-2')?.relaciones).toEqual([
      {
        tipo: 'espera',
        hacia: 'tarea-2/trabajo-1/rato-2',
        explicacion: 'Llegó con ese rato empezado y esperó 1 ms.',
      },
    ]);
  });

  it('el que no llega dice lo que le faltaba', () => {
    const rm = tras('rm', DOS, 4);
    expect(leer(rm, 'tarea-2/trabajo-1')).toEqual([
      'Trabajo 1 de «B»',
      'no llegó a su plazo',
      'Llegó en el 0 y tenía hasta el 7. Al vencer le faltaba 1 ms, y lo que no se ha hecho se tira. De todo ese tiempo, 4 ms los pasó esperando.',
    ]);
    expect(motor.examinar(rm, 'tarea-2/trabajo-1')).toMatchObject({
      padre: 'tarea-2/historia',
      partes: ['tarea-2/trabajo-1/rato-2'],
      relaciones: [
        { hacia: 'tarea-1/trabajo-1/rato-0', explicacion: 'Le hizo esperar 2 ms.' },
        { hacia: 'tarea-1/trabajo-2/rato-5', explicacion: 'Le hizo esperar 2 ms.' },
      ],
    });
    expect(explicar(tras('rm', [una('A', 5, 3)], 1), 'tarea-1/trabajo-1')).toMatch(/le faltaban 2 ms, y/u);
  });

  it('el que tiene entre manos dice lo que le falta', () => {
    expect(leer(tras('rm', DOS, 4), 'tarea-1/trabajo-3')).toEqual([
      'Trabajo 3 de «A»',
      'le faltan 2 ms',
      'Llegó en el 10 y tiene hasta el 15.',
    ]);
  });

  it('el que acaba justo a tiempo lo dice', () => {
    expect(explicar(tras('rm', [una('A', 3, 3)], 1), 'tarea-1/trabajo-1')).toBe(
      'Llegó en el 0 y tenía hasta el 3. Acabó a los 3 ms de llegar, justo cuando vencía su plazo.',
    );
  });

  it('los de una tarea se cuentan juntos', () => {
    expect(motor.examinar(tras('rm', DOS, 4), 'tarea-2/historia')).toMatchObject({
      nombre: 'Los trabajos de «B»',
      valor: '0 a tiempo y 1 tarde',
      partes: ['tarea-2/trabajo-1', 'tarea-2/trabajo-2'],
    });
  });

  it('el que no ha llegado no existe', () => {
    const rm = tras('rm', DOS, 4);
    for (const id of ['trabajo-9', 'trabajo-0', 'trabajo-1/rato-3', 'trabajo-1/rato', 'otra']) {
      expect(motor.examinar(rm, `tarea-1/${id}`)).toBeNull();
    }
  });
});

describe('un rato de procesador', () => {
  it('con prioridades fijas, cuenta cada cuánto llega trabajo', () => {
    const rm = tras('rm', DOS, 4);
    expect(leer(rm, 'tarea-1/trabajo-2/rato-5')).toEqual([
      'Rato de «A», del 5 al 7',
      '2 ms de procesador',
      'Va antes que «B» porque le llega trabajo cada 5 ms y a la otra, cada 7. Lo suelta en el 7 porque ha acabado.',
    ]);
    expect(explicar(rm, 'tarea-2/trabajo-1/rato-2')).toBe(
      'Nadie más tenía trabajo. En el 5 se lo quita «A», a la que le llega trabajo más a menudo.',
    );
    expect(explicar(tras('rm', TRES, 1), 'tarea-1/trabajo-1/rato-0')).toMatch(
      /^Esperaban «sensor» y «pantalla», y a ninguna le llega trabajo más a menudo\. /u,
    );
    expect(explicar(tras('rm', [una('A', 1, 4), una('B', 1, 4)], 1), 'tarea-1/trabajo-1/rato-0')).toMatch(
      /^Le llega trabajo tan a menudo como a «B», y va antes en la lista\. /u,
    );
  });

  it('con prioridades fijas, dice quién ha llegado y va detrás', () => {
    const tareas = [una('A', 4, 6), una('B', 1, 9), una('C', 1, 3)];
    expect(explicar(tras('rm', [una('A', 5, 8), una('B', 1, 12)], 6), 'tarea-1/trabajo-2/rato-8')).toMatch(
      / En el 12 llegó trabajo para «B», que va detrás\. /u,
    );
    expect(explicar(tras('rm', tareas, 2), 'tarea-1/trabajo-1/rato-1')).toMatch(/ se lo quita «C», /u);
  });

  it('con el plazo más cercano, compara los plazos', () => {
    const edf = tras('edf', DOS, 3);
    expect(explicar(edf, 'tarea-1/trabajo-1/rato-0')).toBe(
      'Su plazo vence en el 5 y el de «B», en el 7. Lo suelta en el 2 porque ha acabado.',
    );
    expect(explicar(edf, 'tarea-2/trabajo-1/rato-2')).toBe(
      'Nadie más tenía trabajo. En el 5 llegó trabajo para «A», pero no vence hasta el 10. Lo suelta en el 6 porque ha acabado.',
    );
    expect(explicar(tras('edf', TRES, 1), 'tarea-1/trabajo-1/rato-0')).toMatch(
      /^Su plazo vence en el 5, y ninguno de los otros vence antes: el de «sensor», en el 7 y el de «pantalla», en el 40\. /u,
    );
    expect(explicar(tras('edf', [una('A', 1, 4), una('B', 1, 4)], 1), 'tarea-1/trabajo-1/rato-0')).toMatch(
      /^Su plazo vence en el 4, igual que el de «B», y va antes en la lista\. /u,
    );
  });

  it('si se lo quitan porque otra vence antes, también lo dice', () => {
    const estado = tras('edf', [una('A', 6, 20), una('B', 1, 4)], 2);
    expect(explicar(estado, 'tarea-1/trabajo-1/rato-1')).toMatch(
      /En el 4 se lo quita «B», que tiene el plazo más cerca\.$/u,
    );
  });

  it('el que sigue y el que vence', () => {
    expect(explicar(tras('edf', DOS, 2), 'tarea-2/trabajo-1/rato-2')).toMatch(/ Todavía lo tiene\.$/u);
    expect(explicar(tras('rm', [una('A', 5, 3)], 1), 'tarea-1/trabajo-1/rato-0')).toBe(
      'Nadie más tenía trabajo. Lo suelta en el 3 porque ha vencido su plazo.',
    );
  });
});

describe('las cuentas, paso a paso', () => {
  const inicio = tras('rm', TRES, 0);

  it('cada vuelta de la respuesta es la del capítulo', () => {
    const vueltas = [1, 2, 3, 4].map((cual) => leer(inicio, `tarea-3/respuesta/vuelta-${cual}`)?.slice(1));
    expect(vueltas).toEqual([
      ['20 ms', 'Se empieza por lo que necesita ella, 20 ms.'],
      [
        '30 ms',
        'En 20 ms, «motor» llega 4 veces y «sensor» llega 3 veces. Con lo suyo delante, 20 + 4 + 6 = 30 ms.',
      ],
      [
        '36 ms',
        'En 30 ms, «motor» llega 6 veces y «sensor» llega 5 veces. Con lo suyo delante, 20 + 6 + 10 = 36 ms.',
      ],
      [
        '40 ms',
        'En 36 ms, «motor» llega 8 veces y «sensor» llega 6 veces. Con lo suyo delante, 20 + 8 + 12 = 40 ms. En 40 ms no llega nadie más, y aquí se para.',
      ],
    ]);
  });

  it('la que se pasa dice por cuánto era', () => {
    expect(explicar(tras('rm', DOS, 0), 'tarea-2/respuesta/vuelta-3')).toMatch(
      /^En 6 ms, «A» llega 2 veces\. .* = 8 ms\. Su plazo son 7 ms, y ya se ha pasado\.$/u,
    );
  });

  it('con el plazo más cercano no hay cuenta de respuesta, ni más vueltas de las que hay', () => {
    expect(motor.examinar(tras('edf', DOS, 0), 'tarea-2/respuesta/vuelta-1')).toBeNull();
    expect(motor.examinar(inicio, 'tarea-3/respuesta/vuelta-5')).toBeNull();
    expect(motor.examinar(inicio, 'tarea-3/respuesta/otra')).toBeNull();
  });

  it('cada tarea sabe qué parte pide', () => {
    expect(motor.examinar(inicio, 'cuentas/uso')?.partes).toEqual([
      'cuentas/uso/1',
      'cuentas/uso/2',
      'cuentas/uso/3',
    ]);
    expect(leer(inicio, 'cuentas/uso/3')).toEqual([
      'Lo que pide «pantalla»',
      '50,0\u00a0%',
      'Necesita 20 ms de cada 40.',
    ]);
    expect(motor.examinar(inicio, 'cuentas/uso/4')).toBeNull();
  });
});
