import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeFallos } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Quien } from './motor.ts';

const PAGINAS = 4;

const acciones = (desde: number, hasta: number): fc.Arbitrary<Accion> =>
  fc.oneof(
    {
      weight: 6,
      arbitrary: fc.record({
        tipo: fc.constantFrom('leer' as const, 'escribir' as const),
        proceso: fc.constantFrom<Quien>('padre', 'hijo'),
        pagina: fc.integer({ min: desde, max: hasta }),
      }),
    },
    { weight: 1, arbitrary: fc.constantFrom<Accion>({ tipo: 'fork' }, { tipo: 'acabar' }) },
  );

probarAccionesDelLector(mesaDeFallos, acciones(-1, PAGINAS));

const historias = fc.array(acciones(0, PAGINAS - 1), { maxLength: 40 });

const vivir = (alDividirse: Configuracion['alDividirse'], historia: readonly Accion[]): Estado =>
  historia.reduce(
    (estado, accion) => motor.reducir(estado, accion).estado,
    motor.iniciar({ paginas: PAGINAS, alDividirse, guion: [] }),
  );

/** Lo que leería un proceso en cada página. Una sin estrenar se lee como un cero. */
const loQueLee = (estado: Estado, quien: Quien): readonly number[] =>
  (estado[quien]?.entradas ?? []).map((entrada) =>
    entrada === null ? 0 : (estado.marcos[entrada.marco]?.valor ?? -1),
  );

/** Lo que tendría que leer, sin tablas, ni marcos, ni permisos: dos listas de números. */
function sinTrucos(historia: readonly Accion[]): Readonly<Record<Quien, readonly number[]>> {
  let padre: readonly number[] = Array.from({ length: PAGINAS }, () => 0);
  let hijo: readonly number[] | null = null;
  let ultimoHijo: readonly number[] = [];
  for (const accion of historia) {
    if (accion.tipo === 'fork') hijo ??= padre;
    else if (accion.tipo === 'acabar') hijo = null;
    else if (accion.tipo === 'escribir') {
      const escrita = (otra: readonly number[], valor: number) => otra.with(accion.pagina, valor);
      if (accion.proceso === 'padre') padre = escrita(padre, 1);
      else if (hijo !== null) hijo = escrita(hijo, 2);
    }
    if (hijo !== null) ultimoHijo = hijo;
  }
  return { padre, hijo: hijo ?? ultimoHijo.map(() => 0) };
}

const copias = ({ padre, hijo }: Estado): number => padre.copias + (hijo?.copias ?? 0);

describe('leyes de la copia en escritura', () => {
  test.prop([historias, fc.constantFrom('compartir' as const, 'copiar-todo' as const)])(
    'cada proceso lee lo suyo, como si `fork` lo hubiera copiado todo',
    (historia, alDividirse) => {
      const estado = vivir(alDividirse, historia);
      const { padre, hijo } = sinTrucos(historia);
      expect(loQueLee(estado, 'padre')).toEqual(padre);
      expect(loQueLee(estado, 'hijo')).toEqual(hijo);
    },
  );

  test.prop([historias])('con un solo `fork` nunca copia más que copiándolo todo', (historia) => {
    const primero = historia.findIndex(({ tipo }) => tipo === 'fork');
    const una = historia.filter(({ tipo }, lugar) => tipo !== 'fork' || lugar === primero);
    expect(copias(vivir('compartir', una))).toBeLessThanOrEqual(copias(vivir('copiar-todo', una)));
  });

  test.prop([historias])('y nunca falla menos', (historia) => {
    const fallos = ({ padre }: Estado): number => padre.fallos;
    expect(fallos(vivir('compartir', historia))).toBeGreaterThanOrEqual(
      fallos(vivir('copiar-todo', historia)),
    );
  });

  test.prop([historias])('repetir un acceso no falla nunca', (historia) => {
    let estado = motor.iniciar({ paginas: PAGINAS, alDividirse: 'compartir', guion: [] });
    for (const accion of historia) {
      estado = motor.reducir(estado, accion).estado;
      const otraVez = motor.reducir(estado, accion).sucesos;
      expect(otraVez.filter(({ tipo }) => tipo === 'fallo')).toEqual([]);
    }
  });

  test.prop([historias])('un guion se acaba siempre, como mucho en tantos pasos como tiene', (guion) => {
    let estado = motor.iniciar({ paginas: PAGINAS, alDividirse: 'compartir', guion });
    let pasos = 0;
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      estado = motor.reducir(estado, accion).estado;
      pasos += 1;
      expect(pasos).toBeLessThanOrEqual(guion.length);
    }
  });
});
