import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { casillas } from './casillas.ts';
import { guardar, loQuePone } from './escrito.ts';
import type { EstadoDelVisor } from './estado.ts';
import { LARGO, LECTURAS } from './estado.ts';
import { alcance, leer } from './lecturas.ts';
import { motor } from './motor.ts';

const estado: fc.Arbitrary<EstadoDelVisor> = fc
  .record({
    bytes: fc.array(fc.oneof(fc.integer({ min: 0, max: 255 }), fc.integer({ min: 0x20, max: 0x7e })), {
      minLength: LARGO,
      maxLength: LARGO,
    }),
    cursor: fc.integer({ min: 0, max: LARGO - 1 }),
    orden: fc.constantFrom('little', 'big'),
    como: fc.constantFrom(...LECTURAS),
  })
  .map((algo) => motor.iniciar({ ...algo, guion: [] }));

describe('propiedades de lo que se escribe a mano', () => {
  it('guardar lo que ya pone deja la lectura como estaba', () => {
    fc.assert(
      fc.property(estado, (antes) => {
        const { como } = antes;
        const texto = loQuePone(antes);
        const accion = guardar(texto, como);
        if (accion === null) {
          expect(texto).toBe('');
          return;
        }
        const despues = motor.reducir(antes, accion).estado;
        // Un texto que se paraba a medias se queda en lo que se leía.
        const enComun = accion.tipo === 'escribir-texto' ? 'utf-8' : como;
        const leido = leer(antes, enComun);
        const vuelto = leer(despues, enComun);
        if (leido.clase === 'texto' && vuelto.clase === 'texto') {
          expect(vuelto.texto).toBe(leido.texto);
          expect(vuelto.error).toBeNull();
        } else {
          expect(vuelto).toEqual(leido);
          expect(despues.bytes).toEqual(antes.bytes);
        }
      }),
      { numRuns: casos(1500) },
    );
  });

  it('las casillas que usa una lectura son las que dice su alcance, y toda letra que empieza acaba', () => {
    fc.assert(
      fc.property(estado, (antes) => {
        const todas = casillas(antes);
        const usadas = todas.flatMap(({ clase }, lugar) =>
          clase === 'letra' || clase === 'peso' || clase === 'decimal' ? [lugar] : [],
        );
        expect(usadas).toEqual(
          Array.from({ length: alcance(antes, antes.como) }, (_, lugar) => antes.cursor + lugar),
        );
        // Una letra no empieza hasta que ha acabado la de antes.
        const lindes = todas.flatMap(({ empieza, acaba }) => [
          ...(empieza ? ['empieza'] : []),
          ...(acaba ? ['acaba'] : []),
        ]);
        expect(lindes).toEqual(lindes.map((_, cual) => (cual % 2 === 0 ? 'empieza' : 'acaba')));
        expect(lindes.length % 2).toBe(0);
      }),
      { numRuns: casos(1500) },
    );
  });
});
