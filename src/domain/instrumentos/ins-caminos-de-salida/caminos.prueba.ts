import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { motor } from './motor.ts';
import { LLAMADAS, VERSIONES } from './estado.ts';
import type { Configuracion, Estado } from './estado.ts';

function entera(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}

const LETRAS = { cerrojo: 'C', bufer: 'B', archivo: 'A' } as const;

const grabado = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(JSON.parse(readFileSync('ejemplos/raii/salidas-del-instrumento/resultados.json', 'utf8')));

describe('las veintiuna salidas', () => {
  const segunElMotor = VERSIONES.flatMap((version) =>
    [...LLAMADAS, null].map((falla) => {
      const { devueltos, tiene } = entera({ version, conAviso: true, falla });
      const letras = (cuales: Estado['tiene']): string => cuales.map((uno) => LETRAS[uno]).join('');
      return `${version} ${falla ?? 'bien'}: devuelve [${letras(devueltos)}] y deja [${letras(tiene)}]`;
    }),
  );

  it.each(['gcc', 'clang'])('son las del programa compilado con %s', (paso) => {
    const salida = grabado.pasos
      .find(({ id }) => id === paso)
      ?.salida.trimEnd()
      .split('\n');
    expect(salida).toEqual(segunElMotor);
  });
});
