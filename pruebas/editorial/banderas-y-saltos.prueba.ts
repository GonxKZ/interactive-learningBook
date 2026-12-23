import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-banderas-y-saltos/lamina.ts';
import {
  banderasDe,
  estadoDelPaso,
  montaje,
  PASOS,
  REPOSO,
  salta,
  saltaEnRiscv,
} from '#contenido/laminas/lam-banderas-y-saltos/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-banderas-y-saltos/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const todos: readonly Estado[] = Object.values(PASOS).flat();
type Recorrido = keyof typeof PASOS;
/** Cómo acaba un recorrido, con todo hecho. */
const alFinal = (recorrido: Recorrido): Estado => PASOS[recorrido].at(-1) ?? REPOSO;
const solido = (uno: Estado, id: string): Solido | undefined =>
  montaje(uno).solidos.find((otro) => otro.id === id);
const letras = (uno: Estado, id: string): readonly string[] =>
  solido(uno, id)?.impresos?.map(({ texto }) => texto) ?? [];

describe('la decisión', () => {
  it('con cualquier pareja, cada salto acierta con su lectura de los números', () => {
    const conSigno = (byte: number): number => (byte > 127 ? byte - 256 : byte);
    for (let a = 0; a < 256; a += 1) {
      for (let b = 0; b < 256; b += 1) {
        const uno: Estado = { ...REPOSO, a, b };
        const [mayor, encima] = [salta(uno, 'jg'), salta(uno, 'ja')];
        if (mayor !== conSigno(a) > conSigno(b) || encima !== a > b || saltaEnRiscv(uno) !== mayor) {
          throw new Error(`Falla con ${a} y ${b}`);
        }
      }
    }
  });
  it('cuenta los tres casos como los cuenta la lámina', () => {
    expect(banderasDe(alFinal('con-signo'))).toMatchObject({ zf: false, sf: true, of: false, cf: false });
    expect(salta(alFinal('con-signo'), 'jg')).toBe(false);
    expect(salta(alFinal('sin-signo'), 'ja')).toBe(true);
    expect(banderasDe(alFinal('desborde'))).toMatchObject({ zf: false, sf: false, of: true });
    expect(salta(alFinal('desborde'), 'jg')).toBe(false);
    expect(saltaEnRiscv(alFinal('sin-banderas'))).toBe(true);
  });
});

describe('el montaje', () => {
  it('tiene algún sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = montaje(REPOSO).solidos.map(({ pieza }) => pieza);
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });
  it('conserva los mismos sólidos en todos los pasos, sin repetir nombres', () => {
    // El hilo del contador no está hasta que se salta.
    const ids = (uno: Estado): readonly string[] =>
      montaje(uno)
        .solidos.map(({ id }) => id)
        .filter((id) => id !== 'hilo-del-contador');
    expect(new Set(ids(REPOSO)).size).toBe(ids(REPOSO).length);
    for (const uno of todos) expect(ids(uno)).toEqual(ids(REPOSO));
  });
  it('escribe cada número de las dos maneras', () => {
    expect(letras(REPOSO, 'peana-dil')).toEqual(['dil']);
    expect(letras(REPOSO, 'valor-dil')).toEqual(['con signo −1', 'sin signo 255']);
    expect(letras(REPOSO, 'valor-resultado')).toEqual(['con signo −2', 'sin signo 254']);
    expect(letras(alFinal('desborde'), 'valor-dil')).toEqual(['con signo −128', 'sin signo 128']);
    expect(letras(alFinal('desborde'), 'valor-resultado')).toEqual(['con signo 127', 'sin signo 127']);
  });
  it('iza las banderas que valen 1 y deja abajo las demás', () => {
    const altura = (uno: Estado, cual: string): number => solido(uno, `${cual}-tela`)?.en[1] ?? 0;
    expect(altura(REPOSO, 'sf')).toBeGreaterThan(altura(REPOSO, 'of') + 1);
    expect(altura(alFinal('desborde'), 'of')).toBeGreaterThan(altura(alFinal('desborde'), 'sf') + 1);
    expect(letras(REPOSO, 'sf-placa')).toEqual(['SF 1']);
    expect(solido(REPOSO, 'sf-tela')?.luz).toBe(1);
  });
  it('la bola está en la siguiente o en el destino, según el salto que lleva el programa', () => {
    const donde = (uno: Estado): number => solido(uno, 'bola-del-contador')?.en[0] ?? 0;
    const de = (uno: Estado, id: string): number => (solido(uno, id)?.en[0] ?? 0) - 2.7;
    expect(donde(alFinal('con-signo'))).toBeCloseTo(de(REPOSO, 'linea-siguiente'));
    expect(donde(alFinal('sin-signo'))).toBeCloseTo(de(REPOSO, 'linea-destino'));
    expect(letras(alFinal('sin-signo'), 'linea-salto')).toEqual(['ja destino']);
  });
  it('antes de restar no hay resultado, ni banderas, ni nada decidido', () => {
    const antes = estadoDelPaso('con-signo', 0);
    expect(letras(antes, 'valor-resultado')).toEqual([]);
    expect(letras(antes, 'resultado-bit-7')).toEqual([]);
    expect(['of', 'sf', 'zf', 'cf'].map((cual) => letras(antes, `${cual}-placa`))).toEqual([
      ['OF'],
      ['SF'],
      ['ZF'],
      ['CF'],
    ]);
    expect(['jg', 'ja', 'blt'].map((cual) => letras(antes, `letrero-${cual}`))).toEqual([
      ['jg'],
      ['ja'],
      ['RISC-V', 'blt a1, a0'],
    ]);
    const conLuz = montaje(antes).solidos.filter(({ id, luz = 0 }) => luz > 0 && !/^(?:dil|sil)-/u.test(id));
    expect(conLuz.map(({ id }) => id)).toEqual(['bola-del-contador']);
  });
  it('cada cosa ocurre en el paso en el que se cuenta', () => {
    const placas = (recorrido: Recorrido): readonly string[] =>
      PASOS[recorrido].map((uno) =>
        ['of', 'sf', 'zf', 'cf'].flatMap((cual) => letras(uno, `${cual}-placa`)).join(' '),
      );
    expect(placas('con-signo')).toEqual([
      'OF SF ZF CF',
      'OF SF ZF CF',
      'OF SF ZF CF',
      'OF SF 1 ZF CF',
      'OF 0 SF 1 ZF CF',
      'OF 0 SF 1 ZF 0 CF 0',
      'OF 0 SF 1 ZF 0 CF 0',
    ]);
    expect(placas('sin-signo').slice(0, 4)).toEqual([
      'OF SF ZF CF',
      'OF SF ZF CF 0',
      'OF SF ZF 0 CF 0',
      'OF 0 SF 1 ZF 0 CF 0',
    ]);
    expect(placas('desborde').slice(1)).toEqual([
      'OF SF ZF CF',
      'OF SF 0 ZF CF',
      'OF 1 SF 0 ZF CF',
      'OF 1 SF 0 ZF 0 CF 0',
    ]);
    const decide = PASOS['con-signo'].map((uno) => letras(uno, 'letrero-jg')[1]);
    expect(decide).toEqual([undefined, undefined, undefined, undefined, undefined, 'no salta', 'no salta']);
  });
  it('en RISC-V se decide sin mover ninguna bandera', () => {
    const [antes, despues] = PASOS['sin-banderas'];
    expect(letras(despues, 'letrero-blt').at(-1)).toBe('salta');
    const cambian = montaje(despues).solidos.filter(
      (uno) => JSON.stringify(uno) !== JSON.stringify(solido(antes, uno.id)),
    );
    expect(cambian.map(({ id }) => id)).toEqual(['bloque-blt', 'letrero-blt']);
  });
  it('la bola pasa por la comparación y por el salto antes de llegar', () => {
    const z = (uno: Estado, id: string): number => solido(uno, id)?.en[2] ?? 0;
    const lineas = PASOS['con-signo'].map(
      (uno) =>
        ['linea-comparar', 'linea-salto', 'linea-siguiente'].find(
          (id) => z(uno, id) === z(uno, 'bola-del-contador'),
        ) ?? '',
    );
    expect(lineas).toEqual([
      'linea-comparar',
      'linea-comparar',
      ...Array.from({ length: 4 }, () => 'linea-salto'),
      'linea-siguiente',
    ]);
  });
  it('hay un estado por cada paso de cada recorrido', () => {
    expect(Object.fromEntries(Object.entries(PASOS).map(([id, estados]) => [id, estados.length]))).toEqual(
      Object.fromEntries(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length])),
    );
  });
});
