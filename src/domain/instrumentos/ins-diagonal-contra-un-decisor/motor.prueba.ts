import { describe, expect, it } from 'vitest';
import type { Decisor, Programa } from './decisores.ts';
import { contrariaDe } from './decisores.ts';
import { mesaDeLaDiagonal } from './instrumento.ts';
import type { Configuracion } from './motor.ts';
import { cambiarDecisor, motor } from './motor.ts';

const deMil: Decisor = { tipo: 'limite', pasos: 1000 };
const cuenta = (hasta: number): Programa => ({ tipo: 'cuenta', hasta });

function historia(configuracion: Configuracion) {
  let estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  return { estado, textos, valor: (id: string) => motor.examinar(estado, id)?.valor };
}

describe('el decisor de mil pasos contra su contraria', () => {
  const { estado, textos, valor } = historia({ decisor: deMil, programa: contrariaDe(deMil) });

  it('contesta, se ejecuta de verdad y se compara', () => {
    expect(textos).toEqual([
      'El decisor contesta que no se para. Ha gastado 1000 pasos.',
      'Al ejecutarlo de verdad, se para. Ha dado 1002 pasos.',
      'El decisor se ha equivocado. Dijo que no se para, y se para.',
    ]);
    expect(motor.reducir(estado, { tipo: 'seguir' })).toEqual({ estado, sucesos: [{ tipo: 'ya-esta' }] });
  });

  it('las piezas enseñan lo mismo cuando ya se sabe, y no antes', () => {
    expect([valor('respuesta'), valor('ejecucion'), valor('veredicto')]).toEqual([
      'no se para',
      'se para en 1002 pasos',
      'falla',
    ]);
    const alEmpezar = motor.iniciar({ decisor: deMil, programa: contrariaDe(deMil) });
    expect(['respuesta', 'ejecucion', 'veredicto'].map((id) => motor.examinar(alEmpezar, id)?.valor)).toEqual(
      ['todavía nada', 'sin ejecutar', 'sin comparar'],
    );
  });

  it('explica por qué no podía acertar', () => {
    expect(motor.examinar(estado, 'veredicto')?.explicacion).toBe(
      'El programa hace justo lo contrario de lo que conteste el decisor. Si hubiera dicho que se para, no se habría parado.',
    );
  });
});

describe('los demás decisores', () => {
  it('el que siempre dice que sí falla porque su contraria da vueltas', () => {
    const si: Decisor = { tipo: 'siempre-si' };
    expect(historia({ decisor: si, programa: contrariaDe(si) }).textos).toEqual([
      'El decisor contesta que se para. Ha gastado 1 paso.',
      'Al ejecutarlo de verdad, en el paso 4 vuelve a estar como antes, así que no se para nunca.',
      'El decisor se ha equivocado. Dijo que se para, y no se para.',
    ]);
  });

  it('el que busca repeticiones tarda lo que tarda en repetirse', () => {
    const deSi = contrariaDe({ tipo: 'siempre-si' });
    expect(historia({ decisor: { tipo: 'repeticion' }, programa: deSi }).textos).toEqual([
      'El decisor contesta que no se para. Ha gastado 4 pasos.',
      'Al ejecutarlo de verdad, en el paso 4 vuelve a estar como antes, así que no se para nunca.',
      'El decisor ha acertado.',
    ]);
  });

  it('el que busca repeticiones no llega a contestar', () => {
    const repeticion: Decisor = { tipo: 'repeticion' };
    const { textos, valor } = historia({ decisor: repeticion, programa: contrariaDe(repeticion) });
    expect(textos).toEqual([
      'El decisor no ha contestado después de 1\u202f000\u202f000 de pasos.',
      'Al ejecutarlo de verdad, no se ha parado después de 2\u202f000\u202f000 de pasos, y leyendo su texto se ve que no se parará.',
      'El decisor no ha contestado, y tenía que contestar siempre. Tampoco sirve.',
    ]);
    expect(valor('veredicto')).toBe('no contesta');
  });

  it('con diez mil pasos acierta con la contraria del de mil', () => {
    const { textos } = historia({ decisor: { tipo: 'limite', pasos: 10_000 }, programa: contrariaDe(deMil) });
    expect(textos).toEqual([
      'El decisor contesta que se para. Ha gastado 1002 pasos.',
      'Al ejecutarlo de verdad, se para. Ha dado 1002 pasos.',
      'El decisor ha acertado.',
    ]);
  });
});

describe('engañarlo sin preguntarle nada', () => {
  it('basta con contar hasta su límite', () => {
    expect(historia({ decisor: deMil, programa: cuenta(998) }).valor('veredicto')).toBe('acierta');
    expect(historia({ decisor: deMil, programa: cuenta(1000) }).valor('veredicto')).toBe('falla');
    const deCienMil: Decisor = { tipo: 'limite', pasos: 100_000 };
    expect(historia({ decisor: deCienMil, programa: cuenta(1000) }).valor('veredicto')).toBe('acierta');
    expect(historia({ decisor: deCienMil, programa: cuenta(100_000) }).valor('veredicto')).toBe('falla');
  });

  it('un programa que da vueltas no lo engaña', () => {
    expect(historia({ decisor: deMil, programa: { tipo: 'da-vueltas' } }).textos.at(-1)).toBe(
      'El decisor ha acertado.',
    );
  });
});

describe('lo que se puede elegir', () => {
  it('al cambiar de decisor, su contraria cambia con él', () => {
    const antes: Configuracion = { decisor: deMil, programa: contrariaDe(deMil) };
    const si: Decisor = { tipo: 'siempre-si' };
    expect(cambiarDecisor(antes, si)).toEqual({ decisor: si, programa: contrariaDe(si) });
    expect(cambiarDecisor({ decisor: deMil, programa: cuenta(3) }, si).programa).toEqual(cuenta(3));
    // La contraria de otro no es la suya: se queda.
    expect(cambiarDecisor({ decisor: si, programa: contrariaDe(deMil) }, deMil).programa).toEqual(
      contrariaDe(deMil),
    );
  });

  it('ningún número se sale de lo que se puede esperar', () => {
    const { decisor, programa } = motor.iniciar({
      decisor: { tipo: 'limite', pasos: 9_000_000 },
      programa: cuenta(9_000_000),
    });
    expect([decisor, programa]).toEqual([{ tipo: 'limite', pasos: 500_000 }, cuenta(500_000)]);
    expect(motor.iniciar({ decisor: { tipo: 'limite', pasos: -3 }, programa: cuenta(-3) })).toMatchObject({
      decisor: { pasos: 1 },
      programa: { hasta: 0 },
    });
  });
});

describe('el texto del programa', () => {
  const lineas = (programa: Programa) => {
    const estado = motor.iniciar({ decisor: deMil, programa });
    return (motor.examinar(estado, 'programa')?.partes ?? []).map((id) => motor.examinar(estado, id)?.valor);
  };

  it('la contraria es la del capítulo', () => {
    expect(lineas(contrariaDe(deMil))).toEqual([
      '`void contraria(const char *programa) {`',
      '`    if (se_para(programa, programa) == 1)`',
      '`        while (1) { }`',
      '`}`',
    ]);
  });

  it('la que cuenta lleva escrito hasta dónde', () => {
    expect(lineas(cuenta(1000))[2]).toBe('`    while (i < 1000) i = i + 1;`');
  });

  it('se señala la línea en la que se queda', () => {
    const si: Decisor = { tipo: 'siempre-si' };
    const { estado } = historia({ decisor: si, programa: contrariaDe(si) });
    expect(motor.examinar(estado, 'programa/linea-3')?.explicacion).toBe(
      'Da vueltas sin hacer nada. Aquí es donde se ha quedado.',
    );
    const mil = historia({ decisor: deMil, programa: contrariaDe(deMil) });
    expect(motor.examinar(mil.estado, 'programa/linea-3')?.explicacion).toBe(
      'Da vueltas sin hacer nada. Esta vez no ha pasado por aquí.',
    );
  });
});

it('las dos escenas son las que cita el capítulo', () => {
  expect(mesaDeLaDiagonal.escenarios.map(({ id }) => id)).toEqual(['elige-decisor', 'mil-pasos']);
});
