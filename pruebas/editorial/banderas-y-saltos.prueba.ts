import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-banderas-y-saltos/lamina.ts';
import {
  banderasDe,
  DE_PARTIDA,
  montaje,
  PASOS,
  salta,
  saltaEnRiscv,
} from '#contenido/laminas/lam-banderas-y-saltos/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-banderas-y-saltos/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const todos = Object.values(PASOS).flat();
const primero = (recorrido: string): Estado => PASOS[recorrido]?.[0] ?? DE_PARTIDA;
const solido = (uno: Estado, id: string): Solido | undefined =>
  montaje(uno).solidos.find((otro) => otro.id === id);
const letras = (uno: Estado, id: string): readonly string[] =>
  solido(uno, id)?.impresos?.map(({ texto }) => texto) ?? [];

describe('la decisión', () => {
  it('con cualquier pareja, cada salto acierta con su lectura de los números', () => {
    const conSigno = (byte: number): number => (byte > 127 ? byte - 256 : byte);
    for (let a = 0; a < 256; a += 1) {
      for (let b = 0; b < 256; b += 1) {
        const uno: Estado = { a, b, salto: 'jg' };
        const [mayor, encima] = [salta(uno, 'jg'), salta(uno, 'ja')];
        if (mayor !== conSigno(a) > conSigno(b) || encima !== a > b || saltaEnRiscv(uno) !== mayor) {
          throw new Error(`Falla con ${a} y ${b}`);
        }
      }
    }
  });
  it('cuenta los tres casos como los cuenta la lámina', () => {
    expect(banderasDe(primero('con-signo'))).toMatchObject({ zf: false, sf: true, of: false, cf: false });
    expect(salta(primero('con-signo'), 'jg')).toBe(false);
    expect(salta(primero('sin-signo'), 'ja')).toBe(true);
    expect(banderasDe(primero('desborde'))).toMatchObject({ zf: false, sf: false, of: true });
    expect(salta(primero('desborde'), 'jg')).toBe(false);
    expect(saltaEnRiscv(primero('sin-banderas'))).toBe(true);
  });
});

describe('el montaje', () => {
  it('tiene algún sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = montaje(DE_PARTIDA).solidos.map(({ pieza }) => pieza);
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });
  it('conserva los mismos sólidos en todos los pasos, sin repetir nombres', () => {
    const ids = (uno: Estado): readonly string[] => montaje(uno).solidos.map(({ id }) => id);
    expect(new Set(ids(DE_PARTIDA)).size).toBe(ids(DE_PARTIDA).length);
    for (const uno of todos) expect(ids(uno)).toEqual(ids(DE_PARTIDA));
  });
  it('escribe cada número de las dos maneras', () => {
    expect(letras(DE_PARTIDA, 'peana-dil')).toEqual(['dil', 'con signo −1', 'sin signo 255']);
    expect(letras(DE_PARTIDA, 'peana-resultado')).toEqual(['con signo −2', 'sin signo 254']);
    expect(letras(primero('desborde'), 'peana-dil')).toEqual(['dil', 'con signo −128', 'sin signo 128']);
    expect(letras(primero('desborde'), 'peana-resultado')).toEqual(['con signo 127', 'sin signo 127']);
  });
  it('iza las banderas que valen 1 y deja abajo las demás', () => {
    const altura = (uno: Estado, cual: string): number => solido(uno, `${cual}-tela`)?.en[1] ?? 0;
    expect(altura(DE_PARTIDA, 'sf')).toBeGreaterThan(altura(DE_PARTIDA, 'of') + 1);
    expect(altura(primero('desborde'), 'of')).toBeGreaterThan(altura(primero('desborde'), 'sf') + 1);
    expect(letras(DE_PARTIDA, 'sf-placa')).toEqual(['SF 1']);
    expect(solido(DE_PARTIDA, 'sf-tela')?.luz).toBe(1);
  });
  it('la bola está en la siguiente o en el destino, según el salto que lleva el programa', () => {
    const donde = (uno: Estado): number => solido(uno, 'bola-del-contador')?.en[0] ?? 0;
    const de = (uno: Estado, id: string): number => (solido(uno, id)?.en[0] ?? 0) - 2.7;
    expect(donde(primero('con-signo'))).toBeCloseTo(de(DE_PARTIDA, 'linea-siguiente'));
    expect(donde(primero('sin-signo'))).toBeCloseTo(de(DE_PARTIDA, 'linea-destino'));
    expect(letras(primero('sin-signo'), 'linea-salto')).toEqual(['ja destino']);
  });
  it('hay un estado por cada paso de cada recorrido', () => {
    expect(Object.fromEntries(Object.entries(PASOS).map(([id, estados]) => [id, estados.length]))).toEqual(
      Object.fromEntries(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length])),
    );
  });
});
