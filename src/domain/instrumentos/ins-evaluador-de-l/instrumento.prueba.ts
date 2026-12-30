import { describe, expect, it } from 'vitest';
import { mesaDelEvaluador } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';

const { motor } = mesaDelEvaluador;
const SIGUE: Accion = { tipo: 'sigue' };
const CON: Configuracion = {
  manera: 'objetos',
  cual: 'repartida',
  cambiada: false,
  porCambiar: false,
};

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
const valor = (estado: Estado, id: string) => motor.examinar(estado, id)?.valor;

describe('la cuenta, paso a paso', () => {
  it('con objetos, un signo espera a sus dos lados y luego devuelve', () => {
    const { estado, textos } = hacer(CON, ...veces(5));
    expect(textos).toEqual([
      'Se llama al `*`. Él llama al de su izquierda y se queda esperando.',
      'Se llama al `+`. Él llama al de su izquierda y se queda esperando.',
      'El `1` devuelve su valor a quien lo ha llamado.',
      'El `2` devuelve su valor a quien lo ha llamado.',
      'El `+` ya tiene los dos lados, 1 y 2. Devuelve 3.',
    ]);
    expect(valor(estado, 'nodo-2')).toBe('da 3');
    expect(valor(estado, 'nodo-6')).toBe('esperando a su derecha');
    expect(valor(estado, 'espera')).toBe('1 llamada esperando');
  });

  it('en el array se apunta cada resultado en el sitio de su nodo', () => {
    const { estado, textos } = hacer({ ...CON, manera: 'array' }, ...veces(3));
    expect(textos.slice(1)).toEqual([
      'En el sitio 1 hay un número. Se apunta 2 en el otro array.',
      'El `+` lee lo apuntado en el sitio 0 y en el de justo antes, 1 y 2. Apunta 3.',
    ]);
    expect(valor(estado, 'espera')).toBe('3 resultados');
  });

  it('con órdenes, un signo quita dos valores de la pila y deja uno', () => {
    const { estado, textos } = hacer({ ...CON, manera: 'ordenes' }, ...veces(3));
    expect(textos.slice(1)).toEqual([
      'Una `n`. Detrás vienen los 8 bytes de un 2, y va a la pila.',
      'La orden `+` quita los dos de arriba, 1 y 2, y deja 3.',
    ]);
    expect(valor(estado, 'espera')).toBe('1 valor en la pila');
  });

  it.each([
    ['objetos', 10],
    ['array', 7],
    ['ordenes', 7],
  ] as const)('«%s» acaba en %s pasos y vale −3', (manera, pasos) => {
    const { estado, textos } = hacer({ ...CON, manera }, ...veces(pasos));
    expect(motor.siguiente(estado)).toBeNull();
    expect(valor(estado, 'resultado')).toBe('−3');
    expect(textos.at(-1)).toMatch(/La cuenta vale −3\.$/u);
  });
});

describe('poner una cuenta donde había un número', () => {
  it.each([
    [
      'objetos',
      'Se crean dos nodos donde haya sitio y se cambia una dirección, la que guardaba el signo de encima.',
    ],
    ['array', 'Los 5 nodos de detrás se corren dos sitios, y en 2 hay que corregir dónde está su izquierda.'],
    [
      'ordenes',
      'Los 21 bytes de detrás se corren. No hay nada que corregir, porque ninguna orden dice dónde está otra.',
    ],
  ] as const)('«%s»', (manera, cuesta) => {
    const { estado, textos } = hacer({ ...CON, manera }, SIGUE, { tipo: 'cambia' });
    expect(textos.at(-1)).toBe(`Ahora es \`(1 + 2 * 5) * (3 − 4)\`. ${cuesta}`);
    expect(estado).toMatchObject({ dados: 0, cambiada: true });
    expect(motor.describir({ tipo: 'cambia' }, estado)).toBe('Deja otra vez un 2');
  });

  it('en el array se dice qué nodo se ha corrido, y con objetos, cuál tiene otra dirección', () => {
    const explica = (manera: 'objetos' | 'array') => {
      const { estado } = hacer({ ...CON, manera }, { tipo: 'cambia' });
      return motor.examinar(estado, 'nodo-4')?.explicacion;
    };
    expect(explica('array')).toMatch(/16 bytes en total\. Se ha corrido dos sitios\.$/u);
    expect(explica('objetos')).toMatch(/32 bytes en total\. Una de sus dos direcciones es otra\.$/u);
  });

  it('si está por cambiar, cambia en el primer paso y después se calcula', () => {
    const POR_CAMBIAR: Configuracion = { ...CON, manera: 'array', porCambiar: true };
    expect(motor.describir(SIGUE, motor.iniciar(POR_CAMBIAR))).toBe('Pon `2 * 5` donde está el 2');
    const { estado, textos } = hacer(POR_CAMBIAR, SIGUE, SIGUE);
    expect(textos[0]).toMatch(/^Ahora es `\(1 \+ 2 \* 5\)/u);
    expect(estado).toMatchObject({ cambiada: true, porCambiar: false, dados: 1 });
    const antes = hacer(POR_CAMBIAR, { tipo: 'cambia' }, SIGUE).estado;
    expect(antes).toMatchObject({ cambiada: true, porCambiar: false, dados: 1 });
  });

  it('al cambiar de cuenta vuelve a haber siete nodos', () => {
    const { estado } = hacer(CON, { tipo: 'cambia' }, { tipo: 'cuenta', cual: 'a-la-derecha' });
    expect(valor(estado, 'cuenta')).toBe('0 de 7 nodos calculados');
    expect(motor.examinar(estado, 'nodo-7')).toBeNull();
  });
});

it('solo hay relaciones donde un nodo guarda dónde está otro', () => {
  const relaciones = (manera: Configuracion['manera']) =>
    motor.examinar(motor.iniciar({ ...CON, manera }), 'nodo-5')?.relaciones.map(({ hacia }) => hacia);
  expect(relaciones('objetos')).toEqual(['nodo-3', 'nodo-4']);
  expect(relaciones('array')).toEqual(['nodo-3']);
  expect(relaciones('ordenes')).toEqual([]);
});
