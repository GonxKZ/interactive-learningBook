import { describe, expect, it } from 'vitest';
import type { Clase } from '#dominio/instrumentos/ins-especular-y-volver/apunte.ts';
import { motor } from '#dominio/instrumentos/ins-especular-y-volver/motor.ts';
import { viajesDe } from './viajes.ts';

/** Los viajes del último paso, después de hacer esas llamadas. */
const alLlamar = (umbral: number, ...clases: readonly Clase[]) => {
  let paso = motor.reducir(motor.iniciar({ cola: [], umbral }), { tipo: 'sigue' });
  for (const clase of clases) paso = motor.reducir(paso.estado, { tipo: 'llama', clase });
  return viajesDe(paso);
};

describe('lo que se mueve', () => {
  it('el dato va a quien hace la suma', () => {
    expect(alLlamar(2, 'entero')).toEqual([
      { desde: 'llamadas/siguiente', hacia: 'interprete', que: 'suma(1, 1)' },
    ]);
    expect(alLlamar(2, 'entero', 'entero', 'entero')).toEqual([
      { desde: 'llamadas/siguiente', hacia: 'codigo/supuesto', que: 'suma(3, 1)' },
    ]);
  });

  it('al compilar, lo que se ha visto pasa a ser lo que se supone', () => {
    expect(alLlamar(2, 'entero', 'decimal')).toEqual([
      { desde: 'llamadas/siguiente', hacia: 'interprete', que: 'suma(2.5, 1)', tramo: [0, 0.5] },
      { desde: 'interprete/apunte', hacia: 'codigo/supuesto', que: 'números', tramo: [0.5, 1] },
    ]);
  });

  it('si no cabe, va al código y de allí al intérprete', () => {
    expect(alLlamar(2, 'entero', 'entero', 'texto')).toEqual([
      { desde: 'llamadas/siguiente', hacia: 'codigo', que: "suma('a', 'b')", tramo: [0, 0.5] },
      { desde: 'codigo', hacia: 'interprete', que: "suma('a', 'b')", tramo: [0.5, 1] },
    ]);
  });

  it('sin llamada no se mueve nada', () => {
    expect(alLlamar(2)).toEqual([]);
  });
});
