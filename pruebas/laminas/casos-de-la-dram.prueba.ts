import { describe, expect, it } from 'vitest';
import {
  CASOS,
  estadoEn,
  FILA_DE_AL_LADO,
  LLENO,
  OTRA_FILA,
} from '#contenido/laminas/lam-organizacion-de-la-dram/casos.ts';
import lamina from '#contenido/laminas/lam-organizacion-de-la-dram/lamina.ts';
import { enReposo, LADO, LETRA } from '#contenido/laminas/lam-organizacion-de-la-dram/montaje.ts';

const fila = (carga: Uint8Array, cual: number): readonly number[] => [
  ...carga.slice(cual * LADO, (cual + 1) * LADO),
];
const pasos = (caso: string) => lamina.recorridos.find(({ id }) => id === caso)?.pasos ?? [];

describe('los casos de la lámina', () => {
  it('cada caso tiene un estado para cada paso escrito, y ni uno más', () => {
    for (const [caso, instantes] of Object.entries(CASOS))
      expect([caso, instantes.length]).toEqual([caso, pasos(caso).length]);
    const contados = new Set([...Object.keys(CASOS), 'bajar']);
    expect(lamina.recorridos.map(({ id }) => id).filter((id) => !contados.has(id))).toEqual([]);
  });

  it('abrir una fila vacía sus condensadores en los cables, y al cerrarla están otra vez como al principio', () => {
    const antes = fila(estadoEn('leer-con-el-banco-cerrado', 0).carga, LETRA.fila);
    const repartida = fila(estadoEn('leer-con-el-banco-cerrado', 4).carga, LETRA.fila);
    expect(new Set(antes)).toEqual(new Set([0, LLENO]));
    // Mientras se reparte, todos quedan cerca de la mitad, un poco por encima o un poco por debajo.
    repartida.forEach((lleno, i) => {
      expect(Math.abs(lleno - LLENO / 2)).toBeLessThan(LLENO * 0.12);
      expect(lleno > LLENO / 2).toBe(antes[i] === LLENO);
    });
    expect(fila(estadoEn('leer-con-el-banco-cerrado', 9).carga, LETRA.fila)).toEqual(antes);
  });

  it('en el conflicto se cierra una fila antes de abrir la otra: nunca hay dos abiertas', () => {
    const recorrido = Array.from({ length: 51 }, (_, i) => estadoEn('conflicto-de-fila', i / 10));
    expect(recorrido[0]).toMatchObject({ fila: LETRA.fila, abre: 1 });
    expect(recorrido.at(-1)).toMatchObject({ fila: OTRA_FILA, abre: 1 });
    recorrido.forEach((estado, i) => {
      const anterior = recorrido[i - 1];
      if (anterior !== undefined && anterior.fila !== estado.fila) expect(estado.abre).toBeLessThan(0.05);
    });
  });

  it('lo que pierde una fila sin refrescar no llega a cambiar ningún bit', () => {
    const { carga } = estadoEn('refrescar', 0);
    for (const lleno of fila(carga, LETRA.fila))
      expect(lleno === 0 || (lleno > LLENO * 0.6 && lleno < LLENO)).toBe(true);
    expect(new Set(fila(estadoEn('refrescar', 5).carga, LETRA.fila))).toEqual(new Set([0, LLENO]));
  });

  it('al martillear, la fila que se abre no cambia; en la de al lado cae un 1 y el refresco lo deja escrito como 0', () => {
    const { carga: enPaz } = enReposo();
    const intacta = fila(enPaz, LETRA.fila);
    const alLado = fila(enPaz, FILA_DE_AL_LADO);
    expect(fila(estadoEn('martillear', 3).carga, LETRA.fila)).toEqual(intacta);
    const final = fila(estadoEn('martillear', 4).carga, FILA_DE_AL_LADO);
    const cambiados = final.flatMap((lleno, i) => (lleno === alLado[i] ? [] : [[alLado[i], lleno]]));
    expect(cambiados).toEqual([[LLENO, 0]]);
  });
});
