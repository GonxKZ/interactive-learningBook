import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { SENTIDOS } from '#dominio/conexiones/sentidos.ts';
import { esLecturaActual, LECTURA_INICIAL, seguirLectura } from './lectura-actual.ts';
import type { LecturaActual, SucesoDeLectura } from './lectura-actual.ts';

const seguir = (lectura: LecturaActual, ...sucesos: readonly SucesoDeLectura[]): LecturaActual =>
  sucesos.reduce(seguirLectura, lectura);

const elementos = fc.constantFrom<Elemento>('termino:tlb', 'termino:pagina', 'hito:ms-1962', 'recurso:r1');
const sucesos = fc.oneof(
  fc.record({ tipo: fc.constant('llegar' as const), seccion: fc.constantFrom('tlb#a', 'tlb#b') }),
  fc.record({ tipo: fc.constant('cambiar-sentido' as const) }),
  fc.record({ tipo: fc.constant('elegir-sentido' as const), sentido: fc.constantFrom(...SENTIDOS) }),
  fc.record({ tipo: fc.constant('senalar' as const), elemento: fc.option(elementos) }),
  fc.record({ tipo: fc.constant('abrir' as const), elemento: elementos }),
  fc.record({ tipo: fc.constant('volver' as const) }),
  fc.record({ tipo: fc.constant('cerrar' as const) }),
);

describe('lectura actual', () => {
  it('cambiar de sentido no mueve al lector del sitio ni cierra lo que tiene abierto', () => {
    const antes = seguir(
      LECTURA_INICIAL,
      { tipo: 'llegar', seccion: 'tlb#recorrido' },
      { tipo: 'abrir', elemento: 'termino:tlb' },
      { tipo: 'senalar', elemento: 'pieza:lam-cpu#tlb' },
    );
    const despues = seguirLectura(antes, { tipo: 'cambiar-sentido' });
    expect(despues).toEqual({ ...antes, sentido: 'descendente' });
    expect(seguirLectura(despues, { tipo: 'cambiar-sentido' })).toEqual(antes);
    expect(seguirLectura(despues, { tipo: 'elegir-sentido', sentido: 'descendente' })).toEqual(despues);
  });

  it('de una ficha se pasa a otra y se vuelve por el mismo camino', () => {
    const camino = seguir(
      LECTURA_INICIAL,
      { tipo: 'abrir', elemento: 'termino:tlb' },
      { tipo: 'abrir', elemento: 'termino:pagina' },
      { tipo: 'abrir', elemento: 'hito:ms-1962' },
    );
    expect(camino.abiertos).toEqual(['termino:tlb', 'termino:pagina', 'hito:ms-1962']);
    expect(seguirLectura(camino, { tipo: 'volver' }).abiertos).toEqual(['termino:tlb', 'termino:pagina']);
    expect(seguirLectura(camino, { tipo: 'abrir', elemento: 'termino:tlb' }).abiertos).toEqual([
      'termino:tlb',
    ]);
    expect(seguirLectura(camino, { tipo: 'cerrar' }).abiertos).toEqual([]);
  });

  it('lo que se señala en una ficha deja de señalarse al quitarla, pero no lo que se señala en el texto', () => {
    const enLaFicha = seguir(
      LECTURA_INICIAL,
      { tipo: 'abrir', elemento: 'termino:tlb' },
      { tipo: 'abrir', elemento: 'lamina:lam-cpu' },
      { tipo: 'senalar', elemento: 'pieza:lam-cpu#tlb' },
    );
    expect(seguirLectura(enLaFicha, { tipo: 'volver' }).senalado).toBeNull();
    expect(seguirLectura(enLaFicha, { tipo: 'cerrar' }).senalado).toBeNull();
    const enElTexto = seguirLectura(LECTURA_INICIAL, { tipo: 'senalar', elemento: 'termino:tlb' });
    expect(seguirLectura(enElTexto, { tipo: 'cerrar' })).toEqual(enElTexto);
    expect(seguirLectura(enElTexto, { tipo: 'volver' })).toEqual(enElTexto);
  });

  it('abrir una ficha que ya estaba en el camino quita lo que se señalaba en las de encima', () => {
    const enLaFicha = seguir(
      LECTURA_INICIAL,
      { tipo: 'abrir', elemento: 'lamina:lam-cpu' },
      { tipo: 'abrir', elemento: 'lamina:lam-l1' },
      { tipo: 'senalar', elemento: 'pieza:lam-l1#etiqueta' },
    );
    const vuelta = seguirLectura(enLaFicha, { tipo: 'abrir', elemento: 'lamina:lam-cpu' });
    expect(vuelta).toMatchObject({ abiertos: ['lamina:lam-cpu'], senalado: null });
    // Abrir otra vez la que ya está encima no quita nada, así que lo señalado sigue delante.
    expect(seguirLectura(enLaFicha, { tipo: 'abrir', elemento: 'lamina:lam-l1' })).toEqual(enLaFicha);
  });

  it('señalar y dejar de señalar', () => {
    const senalado = seguirLectura(LECTURA_INICIAL, { tipo: 'senalar', elemento: 'termino:tlb' });
    expect(senalado.senalado).toBe('termino:tlb');
    expect(seguirLectura(senalado, { tipo: 'senalar', elemento: null })).toEqual(LECTURA_INICIAL);
  });

  test.prop([fc.array(sucesos)])('el camino de fichas nunca pasa dos veces por el mismo sitio', (lista) => {
    const { abiertos } = seguir(LECTURA_INICIAL, ...lista);
    expect(new Set(abiertos).size).toBe(abiertos.length);
  });

  test.prop([fc.array(sucesos)])('volviendo siempre se llega a tenerlo todo cerrado', (lista) => {
    const lectura = seguir(LECTURA_INICIAL, ...lista);
    const vueltas = lectura.abiertos.map((): SucesoDeLectura => ({ tipo: 'volver' }));
    expect(seguir(lectura, ...vueltas)).toEqual(seguirLectura(lectura, { tipo: 'cerrar' }));
  });

  test.prop([fc.array(sucesos)])(
    'todo estado al que se llega leyendo se reconoce, también guardado como JSON',
    (lista) => {
      const lectura = seguir(LECTURA_INICIAL, ...lista);
      expect(esLecturaActual(lectura)).toBe(true);
      expect(esLecturaActual(JSON.parse(JSON.stringify(lectura)))).toBe(true);
    },
  );

  it('un estado que no se puede seguir usando no se reconoce', () => {
    const bueno = {
      seccion: 'tlb#a',
      sentido: 'ascendente',
      senalado: 'termino:tlb',
      abiertos: ['hito:ms-1962'],
    };
    expect(esLecturaActual(bueno)).toBe(true);
    const malos: unknown[] = [
      null,
      'ascendente',
      { seccion: null, sentido: 'ascendente', senalado: null },
      { ...bueno, seccion: 'tlb' },
      { ...bueno, seccion: 'tlb#' },
      { ...bueno, seccion: '#a' },
      { ...bueno, seccion: 'a#b#c' },
      { ...bueno, seccion: 3 },
      { ...bueno, sentido: 'lateral' },
      { ...bueno, senalado: 'tlb' },
      { ...bueno, senalado: 'termino:' },
      { ...bueno, senalado: ':tlb' },
      { ...bueno, senalado: 'adorno:tlb' },
      { ...bueno, senalado: 7 },
      { ...bueno, abiertos: 'hito:ms-1962' },
      { ...bueno, abiertos: ['hito:ms-1962', 'hito:ms-1962'] },
      { ...bueno, abiertos: ['hito:ms-1962', 'nada'] },
    ];
    for (const malo of malos) expect(esLecturaActual(malo), JSON.stringify(malo)).toBe(false);
    expect(esLecturaActual({ ...bueno, seccion: null, senalado: null, abiertos: [] })).toBe(true);
  });
});
