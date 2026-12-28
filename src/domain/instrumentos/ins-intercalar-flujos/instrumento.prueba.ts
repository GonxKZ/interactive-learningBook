import { describe, expect, it } from 'vitest';
import { mesaDeLosFlujos } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';

const { motor } = mesaDeLosFlujos;
const SIGUE: Accion = { tipo: 'sigue' };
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

describe('la hilera', () => {
  const SE_PIERDE_A2: Configuracion = { modo: 'hilera', sePierden: [3] };

  it('cuenta a quién se le entrega cada trozo', () => {
    const { textos } = hacer(SE_PIERDE_A2, ...veces(10));
    expect([textos[0], textos[3], textos[4], textos[6], textos[9]]).toEqual([
      'Llega `A1`, y los tres se lo dan al navegador.',
      'Se pierde `A2`, de la foto A. Hay que mandarlo de nuevo, y tardará una vuelta.',
      'Llega `B2`. HTTP/1.1 y HTTP/3 se lo dan al navegador. Con HTTP/2 se queda guardado, porque TCP no entrega nada hasta que vuelva el que falta.',
      'Llega `A3`. Es de la misma foto que el que falta, y espera en los tres.',
      'Vuelve `A2`. Con HTTP/2, TCP entrega de golpe los 5 que tenía guardados.',
    ]);
  });
  it('justo antes de que vuelva, HTTP/2 tiene cinco parados y los otros, uno', () => {
    const { estado } = hacer(SE_PIERDE_A2, ...veces(9));
    expect(['http1', 'http2', 'http3'].map((id) => valor(estado, id))).toEqual([
      'espera un trozo',
      'esperan 5 trozos',
      'espera un trozo',
    ]);
    expect(valor(estado, 'http2/b')).toBe('1 de 4 trozos, y esperan 2 trozos');
  });
  it('al volver uno, dice lo que se suelta de verdad', () => {
    const queDice = (...sePierden: readonly number[]): readonly string[] =>
      hacer({ modo: 'hilera', sePierden }, ...veces(20)).textos.filter((texto) => texto.startsWith('Vuelve'));
    expect(queDice(0, 1)).toEqual([
      'Vuelve `A1`. Con HTTP/2 no se mueve nada más, porque falta otro.',
      'Vuelve `B1`. Con HTTP/2, TCP entrega de golpe los 4 que tenía guardados.',
    ]);
    expect(queDice(1, 3)).toEqual([
      'Vuelve `B1`. Con HTTP/2, TCP entrega el que venía detrás y se para otra vez, porque falta otro.',
      'Vuelve `A2`. Con HTTP/2, TCP entrega de golpe los 4 que tenía guardados.',
    ]);
    expect(queDice(11)).toEqual(['Vuelve `C4`. Detrás no había nada esperando.']);
  });
  it('si el que se perdió se pierde otra vez, el siguiente también espera', () => {
    const { textos } = hacer(
      { modo: 'hilera', sePierden: [0, 1] },
      ...veces(6),
      { tipo: 'pierde' },
      ...veces(1),
    );
    expect(textos.slice(-2)).toEqual([
      'Se pierde `A1`, de la foto A, otra vez. Hay que mandarlo de nuevo, y tardará una vuelta.',
      'Vuelve `B1`. Con HTTP/2 se queda guardado, porque delante falta otro.',
    ]);
  });
  it('el lector puede perder el que sale ahora', () => {
    const { estado, textos } = hacer({ modo: 'hilera', sePierden: [] }, { tipo: 'pierde' });
    expect(textos).toEqual([
      'Se pierde `A1`, de la foto A. Hay que mandarlo de nuevo, y tardará una vuelta.',
    ]);
    expect(motor.describir({ tipo: 'pierde' }, estado)).toBe('Pierde `B1`');
  });
});

describe('la carrera', () => {
  const DOS_DE_CADA_CIEN: Configuracion = {
    modo: 'carrera',
    tamano: 'pequenos',
    perdida: 0.02,
    semilla: 189,
  };

  it('con dos de cada cien acaban antes las seis', () => {
    const { estado } = hacer(DOS_DE_CADA_CIEN, ...veces(200));
    expect(estado.modo === 'carrera' && [estado.carrera.seis.vueltas, estado.carrera.una.vueltas]).toEqual([
      26, 107,
    ]);
    expect(motor.siguiente(estado)).toBeNull();
    expect([valor(estado, 'seis'), valor(estado, 'una')]).toEqual([
      '968 de 968 segmentos',
      '968 de 968 segmentos',
    ]);
  });
  it('sin perder nada acaba antes la única', () => {
    const { textos } = hacer({ ...DOS_DE_CADA_CIEN, perdida: 0 }, ...veces(16));
    expect(textos[6]).toBe('Vuelta 7. De las seis no se frena ninguna. La única acaba en 7 vueltas.');
    expect(textos[15]).toBe('Vuelta 16. Las seis acaban en 16 vueltas. La única ya había acabado.');
  });
  it('lo que se tarda se apunta al acabar, y no se borra con otra carrera', () => {
    const acabada = hacer(DOS_DE_CADA_CIEN, ...veces(200)).estado;
    expect(valor(motor.iniciar(DOS_DE_CADA_CIEN), 'medianas')).toBe('aún no se sabe');
    expect(valor(acabada, 'medianas')).toMatch(/^\d+ y \d+ vueltas$/u);
    const otra = motor.reducir(acabada, { tipo: 'perdida', perdida: 0 }).estado;
    expect(valor(otra, 'medianas')).toBe('aún no se sabe');
    expect(otra).toMatchObject({ acabadas: [0.02] });
  });
  it('con otra pérdida o con otra suerte se vuelve a empezar', () => {
    const { estado, textos } = hacer(
      DOS_DE_CADA_CIEN,
      SIGUE,
      { tipo: 'perdida', perdida: 0.005 },
      { tipo: 'otra' },
    );
    expect(estado).toMatchObject({ perdida: 0.005, semilla: 190, carrera: { seis: { vueltas: 0 } } });
    expect(textos.at(-1)).toBe('Otra carrera, perdiendo el 0,5\u00A0% de los segmentos.');
  });
});

it('lo que es de la otra mitad no cambia nada', () => {
  for (const [configuracion, accion] of [
    [{ modo: 'hilera', sePierden: [] }, { tipo: 'otra' }],
    [{ modo: 'carrera', tamano: 'pequenos', perdida: 0, semilla: 1 }, { tipo: 'pierde' }],
  ] as const) {
    const { estado, textos } = hacer(configuracion, accion);
    expect(estado).toEqual(motor.iniciar(configuracion));
    expect(textos).toEqual(['Aquí eso no cambia nada.']);
  }
});
