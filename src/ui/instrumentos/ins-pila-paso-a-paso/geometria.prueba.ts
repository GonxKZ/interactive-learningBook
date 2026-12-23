import { describe, expect, it } from 'vitest';
import { mesaDeLaPila, PALABRAS_A_LA_VISTA } from '#dominio/instrumentos/ins-pila-paso-a-paso/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-pila-paso-a-paso/instrumento.ts';
import { SALUDA_CON_CANARIO } from '#dominio/instrumentos/ins-pila-paso-a-paso/programas.ts';
import { enFila, gruposDe, lasDeCerca, registrosDe, siguePor } from './geometria.ts';

const { motor } = mesaDeLaPila;
function tras(pasos: number, entrada = 'Ada'): Estado {
  let estado = motor.iniciar({ programa: SALUDA_CON_CANARIO, entrada, sinRed: true });
  for (let hechos = 0; hechos < pasos; hechos += 1)
    estado = motor.reducir(estado, { tipo: 'ejecutar' }).estado;
  return estado;
}
const resumen = (estado: Estado): readonly string[] =>
  gruposDe(estado).map(
    ({ funcion, palabras }) =>
      `${funcion ?? 'libre'}: ${palabras.map(({ rotulo, pisada }) => (pisada ? `${rotulo}!` : rotulo || '·')).join(' ')}`,
  );

describe('los renglones de la pila', () => {
  it('se reparten en marcos, y lo que sobra está libre', () => {
    expect(resumen(tras(12))).toEqual(['saluda: vuelta rbp canario · · ·', 'lee: vuelta']);
    expect(resumen(tras(0))).toEqual(['_start: · ·', 'libre: · · · · ·']);
  });
  it('son siempre siete seguidas, con ocho bytes cada una', () => {
    for (const pasos of [0, 5, 12, 20, 60]) {
      const palabras = gruposDe(tras(pasos)).flatMap((grupo) => grupo.palabras);
      const [primera] = palabras;
      expect(palabras.map(({ direccion }) => (primera?.direccion ?? 0) - direccion)).toEqual(
        Array.from({ length: PALABRAS_A_LA_VISTA }, (_, cual) => 8 * cual),
      );
      expect(palabras.every(({ bytes }) => bytes.length === 8)).toBe(true);
    }
  });
  it('se sabe si la pila sigue por arriba y por abajo', () => {
    const sigue = (pasos: number) => siguePor(tras(pasos), gruposDe(tras(pasos)));
    expect(sigue(0)).toEqual({ arriba: false, abajo: true });
    expect(sigue(12)).toEqual({ arriba: true, abajo: true });
  });
  it('se leen como un número, con el byte de más peso a la izquierda', () => {
    const canario = gruposDe(tras(12))
      .flatMap(({ palabras }) => palabras)
      .find(({ rotulo }) => rotulo === 'canario');
    expect(canario?.bytes.map(({ escrito }) => escrito).join('')).toBe('59c52a14e8b87400');
    expect(canario?.bytes[0]?.id).toBe('byte-7-7');
    expect(canario?.bytes[5]).toMatchObject({ escrito: 'b8', letra: null });
    expect(canario?.bytes[6]).toMatchObject({ escrito: '74', letra: 't' });
  });
  it('marcan lo que ha pisado un nombre demasiado largo', () => {
    expect(resumen(tras(18, 'A'.repeat(48)))).toContainEqual(
      expect.stringMatching(/^saluda: vuelta! rbp! canario!/u),
    );
  });
});

describe('los registros', () => {
  it('rsp y rbp señalan un sitio de la pila', () => {
    const senalan = (estado: Estado) =>
      Object.fromEntries(registrosDe(estado).map(({ id, senala }) => [id, senala]));
    expect(senalan(tras(12))).toEqual({
      rax: null,
      rsp: 'palabra-11',
      rbp: 'palabra-6',
      rsi: null,
      rdi: null,
    });
  });
  it('un rbp perdido no señala nada, y se escribe entero', () => {
    const perdido = registrosDe(tras(0)).find(({ id }) => id === 'rbp');
    expect(perdido).toEqual({ id: 'rbp', valor: '0', corto: '0', senala: null });
  });
  it('los números pequeños van en decimal y las direcciones en hexadecimal', () => {
    const [rax, , , , rdi] = registrosDe(tras(13));
    expect(rax?.valor).toBe('0');
    expect(rdi?.valor).toMatch(/^0x7fff/u);
    expect(rdi?.corto).toMatch(/^…[\da-f]{3}$/u);
  });
  it('en una hoja muy estrecha van en una fila si son cuatro o menos', () => {
    expect([1, 3, 4, 5, 6].map(enFila)).toEqual([1, 3, 4, 3, 3]);
  });
});

describe('las instrucciones que se ven en una hoja muy estrecha', () => {
  it('son la que toca y la siguiente, o la de antes si no hay más', () => {
    expect([0, 1, 3, 4].map((cual) => lasDeCerca(cual, 5, false))).toEqual([
      [0, 1],
      [1, 2],
      [3, 4],
      [3, 4],
    ]);
    expect(lasDeCerca(0, 1, false)).toEqual([0, 1]);
  });
  it('si el programa se ha parado o se ha perdido, solo una', () => {
    expect(lasDeCerca(4, 5, true)).toEqual([4]);
    expect(lasDeCerca(-1, 5, true)).toEqual([0]);
  });
});
