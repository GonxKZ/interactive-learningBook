import { expect, it } from 'vitest';
import { dosCerrojos } from './programas.ts';
import { instruccionEn } from './traduccion.ts';

it('un `mutex` es una llamada a la biblioteca de hilos en las dos máquinas', () => {
  for (const maquina of ['x86', 'armv8'] as const) {
    const llamadas = dosCerrojos.hilos[0]?.map((linea) => instruccionEn(maquina, dosCerrojos, linea));
    expect(llamadas?.at(0), maquina).toBe('pthread_mutex_lock');
    expect(llamadas?.at(-1), maquina).toBe('pthread_mutex_unlock');
  }
});
