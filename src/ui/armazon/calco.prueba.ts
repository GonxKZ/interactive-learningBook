import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { cuantosDelante, finalDe, principioDe } from './calco.ts';
import type { Bloque } from './calco.ts';

/** Nombre, primera página, última, y a qué altura empieza y acaba en la primera. */
const bloque = (
  elemento: string,
  desde: number,
  hasta: number,
  arriba: number,
  abajo: number,
): Bloque<string> => ({ elemento, desde, hasta, arriba, abajo });
const llamado =
  (...ids: readonly string[]) =>
  (id: string): boolean =>
    ids.includes(id);

const TEXTO = [
  bloque('uno', 1, 1, 0, 300),
  bloque('nota', 1, 1, 320, 600),
  bloque('dos', 1, 2, 330, 640),
  bloque('titulo', 2, 2, 200, 240),
  bloque('tres', 2, 4, 250, 640),
  bloque('presenta', 5, 5, 0, 60),
  bloque('listado', 5, 5, 70, 400),
  bloque('cuatro', 6, 6, 0, 100),
];

describe('qué bloques hay que copiar para que una página salga igual', () => {
  it('empieza por el primero que se ve, aunque venga de antes', () => {
    expect(principioDe(TEXTO, 1, llamado())).toBe(0);
    expect(principioDe(TEXTO, 2, llamado())).toBe(2);
    expect(principioDe(TEXTO, 3, llamado())).toBe(4);
    expect(principioDe(TEXTO, 5, llamado())).toBe(5);
  });

  it('si el párrafo rodeaba una nota, la nota también', () => {
    expect(principioDe(TEXTO, 2, llamado('nota'))).toBe(1);
    // Aquí la nota ya acaba antes de que empiece el que se ve.
    expect(
      principioDe([bloque('nota', 1, 1, 0, 100), bloque('dos', 1, 2, 330, 640)], 2, llamado('nota')),
    ).toBe(1);
  });

  it('si la nota saltó de página, empieza en la anterior', () => {
    const conSalto = [
      bloque('antes', 3, 3, 0, 400),
      bloque('nota', 4, 4, 0, 200),
      bloque('acompañado', 3, 4, 410, 640),
      bloque('sigue', 4, 4, 60, 300),
    ];
    expect(principioDe(conSalto, 4, llamado('nota'))).toBe(0);
    expect(finalDe(conSalto, 3, llamado())).toBe(3);
  });

  it('acaba en lo último que se ve', () => {
    // «dos» sigue en la 2, y nada de lo que lleva detrás cambia por dónde se parte.
    expect(finalDe(TEXTO, 1, llamado('titulo'))).toBe(3);
    expect(finalDe(TEXTO, 4, llamado('presenta'))).toBe(5);
    expect(finalDe(TEXTO, 6, llamado())).toBe(8);
  });

  it('si lo último sigue en la siguiente y no se separa de lo de detrás, eso también', () => {
    expect(finalDe(TEXTO, 1, llamado('dos'))).toBe(4);
    expect(finalDe(TEXTO, 1, llamado('dos', 'titulo'))).toBe(5);
    // Acaba en su página: por muy pegado que vaya, ya se quedó aquí.
    expect(finalDe(TEXTO, 5, llamado('listado'))).toBe(7);
  });

  it('una página que no existe no copia nada', () => {
    expect(principioDe(TEXTO, 9, llamado())).toBe(-1);
    expect(finalDe(TEXTO, 9, llamado())).toBe(0);
  });
});

describe('los hermanos que se dejan delante', () => {
  test.prop([fc.nat(2000), fc.integer({ min: 1, max: 4 }), fc.integer({ min: 0, max: 8 })])(
    'son pocos, y quien los lleva cumple las mismas reglas de `:nth-child(an + b)`',
    (antes, a, b) => {
      const dejados = cuantosDelante(antes);
      expect(dejados).toBeLessThan(24);
      const cumple = (hermanos: number): boolean => hermanos + 1 >= b && (hermanos + 1 - b) % a === 0;
      expect(cumple(dejados)).toBe(cumple(antes));
    },
  );
});
