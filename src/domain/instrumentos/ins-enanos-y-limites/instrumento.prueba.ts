import { describe, expect, it } from 'vitest';
import {
  CALCULOS,
  elQueManda,
  ENANOS,
  hastaCuantos,
  MEDIDOS,
  SU_ENANO,
  tardaCon,
  tiemposDe,
} from './frenos.ts';
import type { Tuyo } from './frenos.ts';
import { enNs, mesaDeEnanos } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';

const { motor } = mesaDeEnanos;
const SIGUE: Accion = { tipo: 'sigue' };
/** El del ejercicio «Cuántos hilos pongo». */
const TUYO: Tuyo = { cuentas: 2000, lineas: 40, cadena: 0 };
const PLANTILLA: Configuracion = { calculo: 'plantilla', tuyo: TUYO, sinFin: false };
const hacer = (configuracion: Configuracion, ...acciones: readonly Accion[]) => {
  let estado: Estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, textos };
};
const veces = (cuantas: number): readonly Accion[] => Array.from({ length: cuantas }, () => SIGUE);

describe('la plantilla', () => {
  it('nota los tres primeros hilos, y desde ahí tarda lo mismo', () => {
    const { textos } = hacer(PLANTILLA, ...veces(3));
    expect(textos).toEqual([
      'Con 2 hilos las cuentas son 312\u00A0ns. Siguen mandando, y el hilo nuevo se nota.',
      'Con 3 hilos las cuentas son 208\u00A0ns. Ya manda traer las líneas, con 237\u00A0ns, y el siguiente hilo no va a servir.',
      'Con 4 hilos las cuentas son 156\u00A0ns. Da igual, porque manda traer las líneas. Se sigue tardando 237\u00A0ns.',
    ]);
  });
  it('es la única que gana si la memoria da todo lo que se le pida', () => {
    const ganan = CALCULOS.filter(
      (calculo) => tardaCon(MEDIDOS[calculo], 8, true) < tardaCon(MEDIDOS[calculo], 8, false),
    );
    expect(ganan).toEqual(['plantilla']);
    const { textos } = hacer(PLANTILLA, ...veces(7), { tipo: 'memoria' });
    expect(textos.at(-1)).toBe(
      'La memoria da ya todas las líneas que se le pidan a la vez. De 237\u00A0ns se pasa a 78\u00A0ns.',
    );
  });
});

it('con una cadena no sirven los hilos ni la memoria', () => {
  for (const calculo of ['enlaces', 'automata'] as const) {
    const suyo = MEDIDOS[calculo];
    expect(elQueManda(tiemposDe(suyo, 1, false))).toBe('cadena');
    expect(hastaCuantos(suyo, true)).toBe(0);
    expect(tardaCon(suyo, 16, true)).toBe(tardaCon(suyo, 1, false));
  }
});

it('comparando estrellas cada hilo se nota, y sin límite en la memoria no los para nada', () => {
  const { parejas } = MEDIDOS;
  expect(tardaCon(parejas, 1, false) / tardaCon(parejas, 16, false)).toBeCloseTo(16);
  expect(Math.round(hastaCuantos(parejas, false))).toBe(319);
  expect(hastaCuantos(parejas, true)).toBe(Infinity);
});

it('hay trece enanos, y cada cálculo cae donde dijeron en Berkeley', () => {
  expect(ENANOS).toHaveLength(13);
  const suyos = CALCULOS.map((calculo) => ENANOS[SU_ENANO[calculo] - 1]?.freno);
  expect(suyos).toEqual(['cuentas', 'ancho', 'latencia', 'nada']);
});

it('al cambiar de cálculo se quedan los hilos que había', () => {
  const { estado, textos } = hacer(PLANTILLA, ...veces(7), {
    tipo: 'calculo',
    calculo: 'automata',
  });
  expect(estado).toEqual({ calculo: 'automata', tuyo: TUYO, sinFin: false, hilos: 8 });
  expect(textos.at(-1)).toMatch(/Con 8 hilos tarda 1500\u00A0ns, y manda la cadena\.$/u);
});

it('los miles se separan desde las cinco cifras', () => {
  expect([enNs(78.05), enNs(1897), enNs(116_500)]).toEqual([
    '78\u00A0ns',
    '1897\u00A0ns',
    '116\u202F500\u00A0ns',
  ]);
});

describe('el ejercicio «Cuántos hilos pongo»', () => {
  const conEste = (cambia: Partial<Tuyo>): Configuracion => ({
    calculo: 'tuyo',
    tuyo: { ...TUYO, ...cambia },
    sinFin: false,
  });
  const loQueDice = (cambia: Partial<Tuyo>): string | undefined =>
    motor.examinar(hacer(conEste(cambia)).estado, 'tiempo')?.explicacion;
  it('dejan de servir entre 26 y 27, y con la mitad de cuentas, entre 13 y 14', () => {
    expect(loQueDice({})).toMatch(/Los hilos dejan de servir entre 26 y 27\.$/u);
    expect(loQueDice({ cuentas: 1000 })).toMatch(/entre 13 y 14\.$/u);
  });
  it('con la mitad de líneas hacen falta 53', () => {
    expect(loQueDice({ lineas: 20 })).toMatch(/entre 52 y 53\.$/u);
  });
  it('con una suma en cadena, desde dos hilos manda ella', () => {
    const { estado, textos } = hacer(conEste({ cadena: 4 }), ...veces(15));
    expect(textos[0]).toContain('Ya manda la cadena, con 1000\u00A0ns');
    expect(motor.examinar(estado, 'tiempo')?.valor).toBe('1000\u00A0ns');
  });
});
