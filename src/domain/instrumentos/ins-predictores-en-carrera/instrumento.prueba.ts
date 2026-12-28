import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import instrumento, { mesaDePredictores } from './instrumento.ts';
import { comoLeVa, RECIENTES } from './motor.ts';
import type { Accion, Estado } from './motor.ts';
import { CORREDORES } from './predictores.ts';

const { motor, escenarios } = mesaDePredictores;
const escena = (id: string) => {
  const encontrada = escenarios.find((escenario) => escenario.id === id);
  if (encontrada === undefined) throw new Error(`No hay escena «${id}»`);
  return encontrada;
};
const tras = (estado: Estado, pasos: number): Estado =>
  Array.from({ length: pasos }).reduce<Estado>(
    (antes) => motor.reducir(antes, { tipo: 'correr' }).estado,
    estado,
  );
const abrir = (id: string, pasos = 0): Estado => tras(motor.iniciar(escena(id).configuracion), pasos);
const contar = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');
const correr: Accion = { tipo: 'correr' };
const valor = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

describe('la escena de los distintos', () => {
  it('solo gshare acaba acertando C', () => {
    const { prediccion } = escena('solo-si-son-distintos');
    const respuesta = responderEscena(motor, escena('solo-si-son-distintos'));
    if (respuesta?.clase !== 'respondida') throw new Error('la escena no tiene respuesta');
    expect(prediccion?.opciones[respuesta.opcion]).toBe('Solo gshare');
    expect(respuesta.explicacion).toMatch(/gshare falla 0 y el perceptrón, [3-8]\./);
  });

  it('acaba con la tira, sin repetirla', () => {
    const final = abrir('solo-si-son-distintos', 80);
    expect(final.hechos).toBe(240);
    expect(motor.siguiente(final)).toBeNull();
    expect(motor.siguiente(abrir('solo-si-son-distintos', 79))).toEqual(correr);
  });
});

describe('lo que se cuenta', () => {
  it('dice quién falla cada salto', () => {
    expect(contar(abrir('bucle-de-cuatro'), correr)).toBe(
      'A se toma y fallan el de un bit, el de dos bits, gshare y el perceptrón.',
    );
    expect(contar(abrir('bucle-de-cuatro', 44), correr)).toBe('A se toma y falla el de un bit.');
    expect(contar(abrir('bucle-de-cuatro', 45), correr)).toBe('A se toma y aciertan todos.');
    expect(contar(abrir('bucle-de-cuatro', 47), correr)).toBe(
      'A no se toma y fallan el que siempre dice que sí, el de un bit y el de dos bits.',
    );
  });

  it('de tres en tres, cuenta los tres', () => {
    expect(contar(abrir('solo-si-son-distintos'), correr)).toMatch(/^A .+\. B .+\. C .+\.$/);
  });

  it('cuando pasan muchos, dice los fallos de cada uno', () => {
    expect(contar(abrir('tu-tira'), correr)).toMatch(
      /^Pasan 8 saltos\. Fallos de cada uno: Siempre sí, 1; Un bit, 2; Dos bits, 2; Gshare, 6; Perceptrón, \d\.$/,
    );
  });

  it('si fallan todos, lo dice sin enumerarlos', () => {
    const { texto } = motor.narrar({
      tipo: 'corren',
      saltos: [{ sitio: 'B', tomado: false, fallan: CORREDORES }],
      piezas: [],
    });
    expect(texto).toBe('B no se toma y fallan todos.');
  });

  it('al terminar no corre más', () => {
    const final = abrir('bucle-de-cuatro', 48);
    expect(motor.reducir(final, correr).estado).toBe(final);
    expect(contar(final, correr)).toBe('La carrera ha terminado.');
  });
});

describe('cambiar la tira', () => {
  it('le da la vuelta a un salto y no borra lo aprendido', () => {
    const antes = abrir('tu-tira', 2);
    const { estado } = motor.reducir(antes, { tipo: 'cambiar', donde: 7 });
    expect(valor(estado, 'tira')).toBe('SSSSSSSS, van 16 de 160');
    expect(estado.recorridos).toBe(antes.recorridos);
    expect(contar(antes, { tipo: 'cambiar', donde: 7 })).toBe(
      'El salto 8 de la tira ahora se toma. Los predictores siguen con lo que habían aprendido.',
    );
    expect(contar(estado, { tipo: 'cambiar', donde: 7 })).toContain('ahora no se toma');
  });

  it.each([-1, 8, 1.5])('no hay salto %s', (donde) => {
    const estado = abrir('tu-tira');
    expect(motor.reducir(estado, { tipo: 'cambiar', donde }).estado).toBe(estado);
    expect(contar(estado, { tipo: 'cambiar', donde })).toBe('La tira tiene 8 saltos.');
  });

  it('describe lo que va a hacer', () => {
    const tuya = abrir('tu-tira');
    expect(motor.describir({ tipo: 'cambiar', donde: 0 }, tuya)).toBe('Cambia el salto 1 de la tira');
    expect(motor.describir(correr, tuya)).toBe('Pasan 8 saltos');
    expect(motor.describir(correr, abrir('bucle-de-cuatro'))).toBe('Pasa un salto');
  });
});

describe('lo que se puede tocar', () => {
  it('antes de empezar nadie ha apostado', () => {
    const estado = abrir('bucle-de-cuatro');
    expect(CORREDORES.map((id) => valor(estado, id))).toEqual(CORREDORES.map(() => 'todavía no ha apostado'));
    expect(motor.piezas(estado)).toEqual(['tira', 'historia', ...CORREDORES]);
  });

  it('después de 44 saltos, cada uno enseña lo que recuerda', () => {
    const estado = abrir('bucle-de-cuatro', 44);
    expect(valor(estado, 'historia')).toBe('SSSN');
    expect(valor(estado, 'siempre-si')).toBe(`falla 6 de los últimos ${String(RECIENTES)}`);
    expect(valor(estado, 'un-bit')).toBe('falla 12 de los últimos 24');
    expect(valor(estado, 'un-bit/96')).toBe('0');
    expect(valor(estado, 'dos-bits/96')).toBe('2');
    expect(['110', '109', '107', '103'].map((entrada) => valor(estado, `gshare/${entrada}`))).toEqual([
      '3',
      '3',
      '3',
      '0',
    ]);
  });

  it('cada entrada dice de qué salto y de qué historia es', () => {
    const estado = abrir('solo-si-son-distintos', 80);
    const explica = (id: string) => motor.examinar(estado, id)?.explicacion;
    expect(explica('un-bit/96')).toContain('Lo que hizo A');
    expect(explica('dos-bits/112')).toContain('del salto B');
    expect(explica('perceptron/128')).toMatch(/Los pesos del salto C\..* suman -?\d+\./);
    const deC = motor.examinar(estado, 'gshare')?.partes.find((parte) => parte === 'gshare/133');
    expect(deC).toBe('gshare/133');
    expect(explica('gshare/133')).toBe('El contador del salto C para cuando la historia es NSNS.');
  });

  it('las tablas se abren en sus entradas, y la de «siempre sí» no tiene ninguna', () => {
    const estado = abrir('bucle-de-cuatro', 8);
    expect(motor.examinar(estado, 'dos-bits')?.partes).toEqual(['dos-bits/96']);
    expect(motor.examinar(estado, 'dos-bits/96')).toMatchObject({
      padre: 'dos-bits',
      termino: 'contador-saturado',
    });
    expect(motor.examinar(estado, 'un-bit/96')?.termino).toBeUndefined();
    expect(motor.examinar(estado, 'siempre-si')?.partes).toEqual([]);
  });

  it.each(['nada', 'siempre-si/96', 'gshare/1', 'gshare/096', 'dos-bits/96/1'])('no existe %s', (id) => {
    expect(motor.examinar(abrir('bucle-de-cuatro', 8), id)).toBeNull();
  });

  it('solo dos necesitan la historia', () => {
    const estado = abrir('bucle-de-cuatro');
    const necesitan = CORREDORES.filter((id) => (motor.examinar(estado, id)?.relaciones.length ?? 0) > 0);
    expect(necesitan).toEqual(['gshare', 'perceptron']);
  });

  it('donde hay un salto C, lo primero que se dice es cómo le va con él', () => {
    const estado = abrir('solo-si-son-distintos', 80);
    expect(valor(estado, 'gshare')).toBe('falla 0 de los últimos 8 saltos C, y entre todos, 12 de 24');
    expect(valor(estado, 'siempre-si')).toBe('falla 6 de los últimos 8 saltos C, y entre todos, 12 de 24');
  });

  it('una tira larga se resume', () => {
    expect(valor(abrir('solo-si-son-distintos'), 'tira')).toBe('240 saltos, van 0 de 240');
  });
});

it('se registra con su ficha', () => {
  expect(instrumento.ficha.id).toBe('ins-predictores-en-carrera');
});

describe('las cuentas recientes', () => {
  it('se pueden separar por salto', () => {
    const estado = abrir('solo-si-son-distintos', 80);
    expect(comoLeVa(estado, 'gshare', 'C')).toEqual({ fallos: 0, de: 8 });
    expect(comoLeVa(estado, 'gshare').de).toBe(24);
  });
});

describe('los invariantes notan un estado estropeado', () => {
  const sanos = (estado: Estado): readonly boolean[] =>
    motor.invariantes.map(({ seCumple }) => seCumple(estado));
  const estado = abrir('bucle-de-cuatro', 8);

  it('si a uno le falta un salto', () => {
    expect(sanos(estado)).toEqual([true, true]);
    expect(sanos({ ...estado, hechos: 7 })).toEqual([false, true]);
  });

  it.each([
    ['un-bit', 2],
    ['un-bit', -1],
    ['dos-bits', 4],
    ['gshare', -1],
    ['perceptron', 32],
    ['perceptron', -32],
  ] as const)('si %s guarda un %i', (id, guardado) => {
    const { recorridos } = estado;
    const roto = { ...recorridos, [id]: { ...recorridos[id], tabla: { 96: [guardado] } } };
    expect(sanos({ ...estado, recorridos: roto })).toEqual([true, false]);
  });

  it.each([
    ['un-bit', 1],
    ['dos-bits', 3],
    ['perceptron', 31],
    ['perceptron', -31],
  ] as const)('y no se quejan si %s guarda un %i', (id, guardado) => {
    const { recorridos } = estado;
    const justo = { ...recorridos, [id]: { ...recorridos[id], tabla: { 96: [guardado] } } };
    expect(sanos({ ...estado, recorridos: justo })).toEqual([true, true]);
  });
});
