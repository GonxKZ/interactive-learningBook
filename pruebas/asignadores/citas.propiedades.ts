import { fc, it } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { mesaDeLaArena } from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/instrumento.ts';
import type { Accion as AccionDeArena } from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/instrumento.ts';
import { mesaDelBuddy } from '#dominio/instrumentos/ins-sistema-buddy/instrumento.ts';
import type { Accion as AccionDelBuddy } from '#dominio/instrumentos/ins-sistema-buddy/instrumento.ts';
import { cambiadas, contar } from './relato.ts';

const enElBuddy = fc.oneof(
  fc.integer({ min: 0, max: 40 }).map((kib): AccionDelBuddy => ({ tipo: 'pedir', kib })),
  fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f').map((letra): AccionDelBuddy => ({ tipo: 'liberar', letra })),
);

const enLaArena = fc.oneof(
  fc
    .constantFrom(1, 100, 3000, 5000, 70_000, 300_000)
    .map((bytes): AccionDeArena => ({ tipo: 'pedir', bytes })),
  fc.constantFrom('a', 'b', 'c', 'd').map((letra): AccionDeArena => ({ tipo: 'escribir', letra })),
  fc.constantFrom('marcar', 'volver', 'vaciar', 'entregar').map((tipo): AccionDeArena => ({ tipo })),
);

describe('cada narración cita las piezas que cambian, y solo esas', () => {
  it.prop([fc.boolean(), fc.array(enElBuddy, { maxLength: 20 })])(
    'en el sistema buddy',
    (lleno, acciones) => {
      const { motor } = mesaDelBuddy;
      const sigue = ({ tarea }: { tarea: unknown }): AccionDelBuddy | null =>
        tarea === null ? null : { tipo: 'seguir' };
      for (const paso of contar(motor, motor.iniciar({ lleno, guion: [] }), acciones, sigue))
        expect(paso.citadas.toSorted(), paso.texto).toEqual(cambiadas(motor, paso));
    },
  );

  it.prop([fc.array(enLaArena, { maxLength: 12 })])('en la arena', (acciones) => {
    const { motor } = mesaDeLaArena;
    for (const paso of contar(motor, motor.iniciar({ guion: [] }), acciones))
      expect(paso.citadas.toSorted(), paso.texto).toEqual(
        // Las páginas de un tramo recién abierto aparecen con él, y basta con citar el tramo.
        cambiadas(motor, paso).filter(
          (id) => !id.startsWith('pagina-') || motor.examinar(paso.antes, id) !== null,
        ),
      );
  });
});
