import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-anatomia-de-una-instruccion/lamina.ts';
import {
  alternar,
  estadoDelPaso,
  FILAS,
  leida,
  montaje,
  PASOS,
  REPOSO,
} from '#contenido/laminas/lam-anatomia-de-una-instruccion/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-anatomia-de-una-instruccion/montaje.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const solido = (estado: Estado, id: string): Solido | undefined =>
  montaje(estado).solidos.find((uno) => uno.id === id);
const impreso = (estado: Estado, id: string): string | undefined => solido(estado, id)?.impresos?.[0]?.texto;
const textos = (estado: Estado): readonly string[] => FILAS.map((fila) => leida(fila, estado).texto);

/** Los píxeles que ocupa el contorno que el motor pone alrededor de la pieza elegida. */
const CONTORNO = 2.2;

describe('las tres instrucciones', () => {
  it('son las del capítulo', () => {
    expect(textos(REPOSO)).toEqual(['addq (%rdi,%rcx,8), %rax', 'ldr x9, [x0], #8', 'ld a3, 0(a0)']);
  });
  it.each([
    ['b', 0x49, 'addq (%r15,%rcx,8), %rax'],
    ['x', 0x4a, 'addq (%rdi,%r9,8), %rax'],
    ['r', 0x4c, 'addq (%rdi,%rcx,8), %r8'],
    ['w', 0x40, 'addl (%rdi,%rcx,8), %eax'],
  ] as const)('con el bit %s cambiado, el primer byte es %i', (cual, rex, texto) => {
    const cambiada = alternar(REPOSO, cual);
    expect(cambiada.rex).toBe(rex);
    expect(textos(cambiada)[0]).toBe(texto);
    expect(alternar(cambiada, cual)).toEqual(REPOSO);
  });
});

describe('el montaje', () => {
  it('tiene algún sólido de cada pieza de la lámina y ninguno de otra', () => {
    expect(new Set(montaje(REPOSO).solidos.map(({ pieza }) => pieza))).toEqual(
      new Set(lamina.piezas.map(({ id }) => id)),
    );
  });
  it('tiene un taco por cada bit, y ningún nombre repetido', () => {
    const ids = montaje(REPOSO).solidos.map(({ id }) => id);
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
    const tacos = montaje(REPOSO)
      .solidos.filter(({ id }) => id.startsWith(`${pieza}-bit-`))
      .toSorted((uno, otro) => uno.en[0] - otro.en[0]);
    expect(tacos.map(({ impresos }) => impresos?.[0]?.texto).join('')).toBe(bits);
    for (const { luz, impresos } of tacos) expect(luz).toBe(Number(impresos?.[0]?.texto));
  });
  it('los campos llevan el nombre de su registro, con el cuarto bit de REX', () => {
    expect(impreso(REPOSO, 'x86-base-0-nombre')).toBe('rdi');
    expect(impreso(alternar(REPOSO, 'b'), 'x86-base-0-nombre')).toBe('r15');
    expect(impreso(REPOSO, 'x86-indice-0-nombre')).toBe('rcx');
    expect(impreso(REPOSO, 'x86-reg-0-nombre')).toBe('rax');
    expect(impreso(REPOSO, 'aarch64-rn-0-nombre')).toBe('x0');
    expect(impreso(REPOSO, 'aarch64-rd-0-nombre')).toBe('x9');
    expect(impreso(REPOSO, 'riscv-rs1-0-nombre')).toBe('a0');
    expect(impreso(REPOSO, 'riscv-rd-0-nombre')).toBe('a3');
    expect(solido(REPOSO, 'x86-mod-0-nombre')).toBeUndefined();
  });
  it('conserva los sólidos al cambiar un bit, para que se muevan y no aparezcan', () => {
    const ids = (estado: Estado): readonly string[] => montaje(estado).solidos.map(({ id }) => id);
    for (const estado of Object.values(PASOS).flat()) expect(ids(estado)).toEqual(ids(REPOSO));
  });
  /** El tono de un campo encendido. Va aclarado para que, al despiezar, una sombra no parta la cifra. */
  const ENCENDIDO = 0.25;
  /** Los campos con los tacos claros, sin repetir. */
  const claros = (estado: Estado): readonly string[] => [
    ...new Set(
      montaje(estado).solidos.flatMap(({ id, pieza = '', tono }) =>
        id.includes('-bit-') && tono === ENCENDIDO ? [pieza] : [],
      ),
    ),
  ];
  it('en reposo se ven todos los campos igual', () => {
    const { solidos } = montaje(REPOSO);
    const [bits, resto] = [true, false].map((esBit) =>
      solidos.filter(({ id }) => id.includes('-bit-') === esBit),
    );
    expect(bits).toHaveLength(32 + 32 + 16);
    expect(bits?.filter(({ tono }) => tono !== ENCENDIDO)).toEqual([]);
    expect(resto?.filter(({ tono = 0 }) => tono !== 0)).toEqual([]);
  });
  it('al leer se van encendiendo, y al final está entera', () => {
    const deX86 = new Set(
      montaje(REPOSO).solidos.flatMap(({ id, pieza = '' }) => (id.startsWith('x86-bit-') ? [pieza] : [])),
    );
    expect(PASOS.leer.map((estado) => claros(estado).length)).toEqual([1, 2, 3, 5, 7, 9, 11, 12]);
    expect(new Set(claros(PASOS.leer.at(-1) ?? REPOSO))).toEqual(deX86);
  });
  it('en cada paso está encendida la pieza que se nombra, y los ceros no dan luz', () => {
    for (const { id, pasos } of lamina.recorridos) {
      for (const [paso, { pieza }] of pasos.entries()) {
        const estado = estadoDelPaso(id, paso);
        // La de AArch64 se nombra entera: se encienden todos sus campos.
        if (pieza === 'aarch64') expect(claros(estado).every((uno) => uno.startsWith('a-'))).toBe(true);
        else expect(claros(estado)).toContain(pieza);
        for (const { id: cual, tono, luz, impresos } of montaje(estado).solidos) {
          if (cual.includes('-bit-')) expect(luz).toBe(tono === ENCENDIDO ? Number(impresos?.[0]?.texto) : 0);
        }
      }
    }
  });
  it('en un móvil, el contorno de un bit levantado no llega al número de su byte', () => {
    const [ancho, alto] = [390, 520];
    for (const estado of Object.values(PASOS).flat()) {
      const { pose, solidos } = montaje(estado);
      const camara = camaraDe(pose, { ancho, alto });
      const enPantalla = (donde: V3): number => proyectar(camara, donde).y * alto;
      const cajas = solidos.flatMap((uno) => (uno.forma === 'caja' ? [uno] : []));
      for (const { id, en, mide, impresos = [] } of cajas.filter((uno) => /-byte-\d$/u.test(uno.id))) {
        const [numero] = impresos;
        if (numero === undefined) throw new Error(`${id} no lleva número`);
        const pie = enPantalla([en[0], en[1] + mide[1], en[2] + numero.en[1] + 0.37 * numero.cuerpo]);
        const debajo = cajas.filter(
          (uno) =>
            uno.id.includes('-bit-') && Math.abs(uno.en[0] - en[0]) < numero.cuerpo * 0.6 + uno.mide[0] / 2,
        );
        const suyos = debajo.filter((uno) => uno.en[2] > en[2] && uno.en[2] - en[2] < 2);
        expect(suyos).not.toHaveLength(0);
        const cima = Math.min(
          ...suyos.map((uno) =>
            enPantalla([uno.en[0], uno.en[1] + uno.mide[1], uno.en[2] - uno.mide[2] / 2]),
          ),
        );
        expect(cima - pie, id).toBeGreaterThan(CONTORNO);
      }
    }
  });
  it('un campo del que se habla está más alto, aunque sea todo ceros', () => {
    const deReg = (paso: number) => solido(estadoDelPaso('leer', paso), 'x86-reg-0')?.en[1] ?? 0;
    expect(deReg(3)).toBeGreaterThan(deReg(2));
    expect(deReg(2)).toBe(solido(REPOSO, 'x86-reg-0')?.en[1]);
    // Sube entero: la peana, su nombre y sus bits.
    const alzados = montaje(estadoDelPaso('leer', 3)).solidos.filter(
      (uno) => uno.pieza === 'reg' && uno.en[1] > (solido(REPOSO, uno.id)?.en[1] ?? 0),
    );
    expect(alzados.map(({ id }) => id)).toEqual([
      'x86-reg-0',
      'x86-reg-0-nombre',
      'x86-bit-21',
      'x86-bit-20',
      'x86-bit-19',
    ]);
  });
  it('dos campos vecinos suben a alturas distintas', () => {
    const altura = (id: string): number | undefined => solido(REPOSO, id)?.aparte?.[1];
    expect(altura('x86-indice-0')).not.toBe(altura('x86-base-0'));
    expect(altura('x86-escala-0')).not.toBe(altura('x86-indice-0'));
  });
});

it('hay un estado por cada paso de cada recorrido', () => {
  expect(Object.fromEntries(Object.entries(PASOS).map(([id, estados]) => [id, estados.length]))).toEqual(
    Object.fromEntries(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length])),
  );
});
