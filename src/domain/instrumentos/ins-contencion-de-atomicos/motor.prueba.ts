import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeContadores } from './instrumento.ts';
import { lineasPorWarp, MEDIDAS, ocupan, SUMAS } from './medidas.ts';
import { bytesEscritos, motor, sumasEscritas } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const hacer = (acciones: readonly Accion[]): Estado =>
  acciones.reduce(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar({ sitio: 'juntos' }),
  );
const seguir = (veces: number): readonly Accion[] =>
  Array.from({ length: veces }, () => ({ tipo: 'seguir' }));
const valorDe = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

describe('la cuenta de cada reparto', () => {
  it('un warp hace sus sumas con una línea si van seguidos, y con hasta 32 si van separados', () => {
    expect([1, 8, 32, 1024].map((cuantos) => lineasPorWarp(cuantos, 'juntos'))).toEqual([1, 1, 1, 1]);
    expect([1, 8, 32, 1024].map((cuantos) => lineasPorWarp(cuantos, 'separados'))).toEqual([1, 8, 32, 32]);
  });

  it('un millón de contadores separados son 128 MiB, y seguidos, 4', () => {
    expect(bytesEscritos(ocupan(2 ** 20, 'separados'))).toBe('128 MiB');
    expect(bytesEscritos(ocupan(2 ** 20, 'juntos'))).toBe('4 MiB');
    expect(bytesEscritos(ocupan(1, 'juntos'))).toBe('4 bytes');
  });

  it('las sumas son las del capítulo, y se reparten entre todos', () => {
    expect(SUMAS).toBe(67_108_864);
    expect(sumasEscritas(SUMAS)).toBe('67 millones de sumas');
    expect(sumasEscritas(SUMAS / 2 ** 20)).toBe('64 sumas');
  });
});

describe('probar repartos', () => {
  it('empieza con uno y acaba con un millón', () => {
    const uno = hacer(seguir(1));
    expect(valorDe(uno, 'tarda')).toBe('30,9 ms');
    expect(valorDe(uno, 'cola')).toBe('67 millones de sumas');
    const final = hacer(seguir(MEDIDAS.length));
    expect(valorDe(final, 'cola')).toBe('64 sumas');
    expect(motor.siguiente(final)).toBeNull();
    expect(motor.reducir(final, { tipo: 'seguir' }).sucesos).toEqual([{ tipo: 'acabado' }]);
  });

  it('al separarlos se mide otra vez con los mismos, y lo de antes sigue apuntado', () => {
    const estado = hacer([...seguir(9), { tipo: 'poner', sitio: 'separados' }, { tipo: 'medir', cual: 4 }]);
    expect(valorDe(estado, 'tarda')).toBe('4,6 ms');
    expect(valorDe(estado, 'warp')).toBe('32 líneas');
    expect(estado.hechas).toEqual({ juntos: [0, 1, 2, 3, 4, 5, 6, 7, 8], separados: [4, 8] });
  });

  it('lo que no se ha medido no se puede pedir', () => {
    const uno = hacer(seguir(1));
    for (const cual of [-1, 9, 1.5])
      expect(motor.reducir(uno, { tipo: 'medir', cual })).toEqual({
        estado: uno,
        sucesos: [{ tipo: 'no-se-puede' }],
      });
  });
});

probarMesa(mesaDeContadores);
