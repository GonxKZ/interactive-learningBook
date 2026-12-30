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

/** Los que quitan sitio a los de detrás, con lo que se separan de ellos por arriba y por abajo. */
const quitanSitio =
  (margenes: Readonly<Record<string, number>> = {}) =>
  ({ elemento, arriba, abajo }: Bloque<string>): { arriba: number; abajo: number } | null => {
    const margen = margenes[elemento];
    return margen === undefined ? null : { arriba: arriba - margen, abajo: abajo + margen };
  };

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
    expect(principioDe(TEXTO, 1, quitanSitio())).toBe(0);
    expect(principioDe(TEXTO, 2, quitanSitio())).toBe(2);
    expect(principioDe(TEXTO, 3, quitanSitio())).toBe(4);
    expect(principioDe(TEXTO, 5, quitanSitio())).toBe(5);
  });

  it('si el párrafo rodeaba una nota, la nota también', () => {
    expect(principioDe(TEXTO, 2, quitanSitio({ nota: 0 }))).toBe(1);
    // La nota acaba antes de que empiece el que se ve, y con 13 de margen no llega. Con 20 le quita sitio a su primera línea.
    const seguidos = [bloque('nota', 1, 1, 0, 316), bloque('dos', 1, 2, 330, 640)];
    expect(principioDe(seguidos, 2, quitanSitio({ nota: 13 }))).toBe(1);
    expect(principioDe(seguidos, 2, quitanSitio({ nota: 20 }))).toBe(0);
  });

  it('si a la nota la había bajado otra, esa también', () => {
    const conDosNotas = (alturaDeLaSegunda: number): readonly Bloque<string>[] => [
      bloque('nota', 3, 3, 393, 485),
      bloque('uno', 3, 3, 386, 412),
      bloque('otra nota', 3, 3, alturaDeLaSegunda, 578),
      bloque('dos', 3, 3, 496, 574),
      bloque('sigue', 3, 4, 590, 676),
    ];
    // La primera, con su margen, acaba a 498, y ahí mismo empieza el de la segunda.
    expect(principioDe(conDosNotas(511), 4, quitanSitio({ nota: 13, 'otra nota': 13 }))).toBe(0);
    expect(principioDe(conDosNotas(516), 4, quitanSitio({ nota: 13, 'otra nota': 13 }))).toBe(2);
  });

  it('si la letra grande del primer párrafo baja hasta él, el párrafo también', () => {
    const corto = [bloque('primero', 2, 2, 0, 26), bloque('listado', 2, 3, 42, 640)];
    // De tres renglones de 26, le sobran 52. Con el párrafo de tres renglones no le sobra nada.
    expect(principioDe(corto, 3, quitanSitio({ primero: 52 }))).toBe(0);
    const largo = [bloque('primero', 2, 2, 0, 78), bloque('listado', 2, 3, 94, 640)];
    expect(principioDe(largo, 3, quitanSitio({ primero: 0 }))).toBe(1);
  });

  it('si la nota saltó de página, empieza en la anterior', () => {
    const conSalto = [
      bloque('antes', 3, 3, 0, 400),
      bloque('nota', 4, 4, 0, 200),
      bloque('acompañado', 3, 4, 410, 640),
      bloque('sigue', 4, 4, 60, 300),
    ];
    expect(principioDe(conSalto, 4, quitanSitio({ nota: 0 }))).toBe(0);
    expect(finalDe(conSalto, 3, llamado())).toBe(3);

    // Y también si solo hace falta por estar al lado de uno que sigue en la página siguiente.
    const conUnoLargo = [
      ...conSalto.slice(0, 2),
      bloque('acompañado', 3, 3, 410, 520),
      bloque('largo', 4, 5, 0, 640),
      bloque('detrás', 5, 5, 74, 100),
    ];
    expect(principioDe(conUnoLargo, 5, quitanSitio({ nota: 0 }))).toBe(0);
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
    expect(principioDe(TEXTO, 9, quitanSitio())).toBe(-1);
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
