import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-anatomia-de-una-instruccion/lamina.ts';
import {
  alternar,
  DE_PARTIDA,
  FILAS,
  leida,
  montaje,
  PASOS,
} from '#contenido/laminas/lam-anatomia-de-una-instruccion/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-anatomia-de-una-instruccion/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const solido = (estado: Estado, id: string): Solido | undefined =>
  montaje(estado).solidos.find((uno) => uno.id === id);
const impreso = (estado: Estado, id: string): string | undefined => solido(estado, id)?.impresos?.[0]?.texto;
const textos = (estado: Estado): readonly string[] => FILAS.map((fila) => leida(fila, estado).texto);

describe('las tres instrucciones', () => {
  it('son las del capítulo', () => {
    expect(textos(DE_PARTIDA)).toEqual(['addq (%rdi,%rcx,8), %rax', 'ldr x9, [x0], #8', 'ld a3, 0(a0)']);
  });
  it.each([
    ['b', 0x49, 'addq (%r15,%rcx,8), %rax'],
    ['x', 0x4a, 'addq (%rdi,%r9,8), %rax'],
    ['r', 0x4c, 'addq (%rdi,%rcx,8), %r8'],
    ['w', 0x40, 'addl (%rdi,%rcx,8), %eax'],
  ] as const)('con el bit %s cambiado, el primer byte es %i', (cual, rex, texto) => {
    const cambiada = alternar(DE_PARTIDA, cual);
    expect(cambiada.rex).toBe(rex);
    expect(textos(cambiada)[0]).toBe(texto);
    expect(alternar(cambiada, cual)).toEqual(DE_PARTIDA);
  });
});

describe('el montaje', () => {
  it('tiene algún sólido de cada pieza de la lámina y ninguno de otra', () => {
    expect(new Set(montaje(DE_PARTIDA).solidos.map(({ pieza }) => pieza))).toEqual(
      new Set(lamina.piezas.map(({ id }) => id)),
    );
  });
  it('tiene un taco por cada bit, y ningún nombre repetido', () => {
    const ids = montaje(DE_PARTIDA).solidos.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [pieza, cuantos] of [
      ['x86', 32],
      ['aarch64', 32],
      ['riscv', 16],
    ] as const) {
      expect(ids.filter((id) => id.startsWith(`${pieza}-bit-`))).toHaveLength(cuantos);
    }
  });
  it.each([
    ['x86', '01001000000000110000010011001111'],
    ['aarch64', '11111000010000001000010000001001'],
    ['riscv', '0110000100010100'],
  ])('los tacos de %s se leen de izquierda a derecha', (pieza, bits) => {
    const tacos = montaje(DE_PARTIDA)
      .solidos.filter(({ id }) => id.startsWith(`${pieza}-bit-`))
      .toSorted((uno, otro) => uno.en[0] - otro.en[0]);
    expect(tacos.map(({ impresos }) => impresos?.[0]?.texto).join('')).toBe(bits);
    for (const { luz, impresos } of tacos) expect(luz).toBe(Number(impresos?.[0]?.texto));
  });
  it('los campos llevan el nombre de su registro, con el cuarto bit de REX', () => {
    expect(impreso(DE_PARTIDA, 'x86-base-0-nombre')).toBe('rdi');
    expect(impreso(alternar(DE_PARTIDA, 'b'), 'x86-base-0-nombre')).toBe('r15');
    expect(impreso(DE_PARTIDA, 'x86-indice-0-nombre')).toBe('rcx');
    expect(impreso(DE_PARTIDA, 'x86-reg-0-nombre')).toBe('rax');
    expect(impreso(DE_PARTIDA, 'aarch64-rn-0-nombre')).toBe('x0');
    expect(impreso(DE_PARTIDA, 'aarch64-rd-0-nombre')).toBe('x9');
    expect(impreso(DE_PARTIDA, 'riscv-rs1-0-nombre')).toBe('a0');
    expect(impreso(DE_PARTIDA, 'riscv-rd-0-nombre')).toBe('a3');
    expect(solido(DE_PARTIDA, 'x86-mod-0-nombre')).toBeUndefined();
  });
  it('conserva los sólidos al cambiar un bit, para que se muevan y no aparezcan', () => {
    const ids = (estado: Estado): readonly string[] => montaje(estado).solidos.map(({ id }) => id);
    for (const estado of Object.values(PASOS).flat()) expect(ids(estado)).toEqual(ids(DE_PARTIDA));
  });
  it('dos campos vecinos suben a alturas distintas', () => {
    const altura = (id: string): number | undefined => solido(DE_PARTIDA, id)?.aparte?.[1];
    expect(altura('x86-indice-0')).not.toBe(altura('x86-base-0'));
    expect(altura('x86-escala-0')).not.toBe(altura('x86-indice-0'));
  });
});

it('hay un estado por cada paso de cada recorrido', () => {
  expect(Object.fromEntries(Object.entries(PASOS).map(([id, estados]) => [id, estados.length]))).toEqual(
    Object.fromEntries(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length])),
  );
});
