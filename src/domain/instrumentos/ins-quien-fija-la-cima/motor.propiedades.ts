import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaCima } from './instrumento.ts';
import type { Estado, Operacion } from './motor.ts';
import { motor } from './motor.ts';

const letra = fc.constantFrom(...Array.from('abcdefgh'));
const bytes = fc.oneof(
  fc.constantFrom(0, 24, 1000, 5000, 60_000, 131_048, 131_049, 200_000, 33_554_432),
  fc.integer({ min: -2, max: 300_000 }),
);

probarAccionesDelLector(
  mesaDeLaCima,
  fc.oneof(
    { weight: 6, arbitrary: fc.constant({ tipo: 'paso' as const }) },
    { weight: 3, arbitrary: fc.record({ tipo: fc.constant('pedir' as const), bytes }) },
    { weight: 3, arbitrary: fc.record({ tipo: fc.constant('liberar' as const), nombre: letra }) },
    { weight: 1, arbitrary: fc.constant({ tipo: 'recortar' as const }) },
  ),
);

function hacer(estado: Estado, operacion: Operacion): Estado {
  let actual: Estado = { ...estado, programa: [operacion] };
  for (let accion = motor.siguiente(actual); accion !== null; accion = motor.siguiente(actual)) {
    actual = motor.reducir(actual, accion).estado;
  }
  return actual;
}

test.prop([fc.array(fc.tuple(letra, fc.integer({ min: 0, max: 200_000 })), { maxLength: 30 })])(
  'liberarlo todo y llamar a malloc_trim deja como mucho las páginas de lo que guarda la caché',
  (cosas) => {
    const vivos = new Set<string>();
    let estado = motor.iniciar({ programa: [] });
    for (const [nombre, cuantos] of cosas) {
      const vivo = vivos.delete(nombre);
      if (!vivo) vivos.add(nombre);
      estado = hacer(estado, vivo ? { tipo: 'liberar', nombre } : { tipo: 'pedir', nombre, bytes: cuantos });
    }
    for (const nombre of vivos) estado = hacer(estado, { tipo: 'liberar', nombre });
    estado = hacer(estado, { tipo: 'recortar' });

    expect(estado.aparte).toEqual([]);
    const quietos = estado.trozos.filter(({ uso }) => uso.tipo !== 'hueco').length;
    const paginas = estado.presentes.reduce((total, { desde, hasta }) => total + hasta - desde, 0);
    // Cada trozo que no se mueve puede sujetar dos páginas, más la del principio y la del final.
    expect(paginas).toBeLessThanOrEqual(2 * quietos + 2);
  },
);
