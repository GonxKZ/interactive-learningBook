/**
 * Hasta el primer error de un programa, todas las protecciones hacen lo mismo que él. En ese primer error
 * se ve qué mira cada una: aquí se compara con lo que de verdad ha hecho mal.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { Final } from './hechos.ts';
import { variableDe } from './narrar.ts';
import { VERDAD_INICIAL, alcance, juzgar } from './programa.ts';
import type { Ancho, Falta, Instruccion, Verdad } from './programa.ts';
import { crearMemoria, ejecutar } from './protecciones.ts';
import type { EleccionDeProteccion } from './protecciones.ts';

const variable = fc.constantFrom('a', 'b', 'c');
const instruccion: fc.Arbitrary<Instruccion> = fc.oneof(
  {
    weight: 3,
    arbitrary: fc.record({ tipo: fc.constant('pedir' as const), variable, bytes: fc.constantFrom(5, 8, 16) }),
  },
  { weight: 2, arbitrary: fc.record({ tipo: fc.constant('liberar' as const), variable }) },
  { weight: 1, arbitrary: fc.record({ tipo: fc.constant('copiar' as const), de: variable, a: variable }) },
  { weight: 1, arbitrary: fc.record({ tipo: fc.constant('olvidar' as const), variable }) },
  {
    weight: 1,
    arbitrary: fc.record({
      tipo: fc.constant('enlazar' as const),
      en: variable,
      desde: fc.constantFrom(0, 8),
      variable,
    }),
  },
  {
    weight: 3,
    arbitrary: fc
      .tuple(fc.constantFrom<Ancho>(1, 2, 4), fc.integer({ min: -1, max: 9 }), fc.boolean(), variable)
      .map(([ancho, lugar, escribe, suya]): Instruccion => {
        const acceso = { variable: suya, desde: lugar * ancho, ancho };
        return escribe ? { tipo: 'escribir', ...acceso, valor: 0 } : { tipo: 'leer', ...acceso };
      }),
  },
  {
    weight: 1,
    arbitrary: fc.record({
      tipo: fc.constant('texto' as const),
      variable,
      texto: fc.constantFrom('Ana', 'estratos'),
    }),
  },
);

interface PrimerError {
  readonly falta: Falta | null;
  readonly instruccion: Instruccion;
  readonly verdad: Verdad;
  readonly final: Final;
}

/** Ejecuta hasta el primer error, o hasta el final, y dice qué contesta la protección justo ahí. */
function hastaElError(programa: readonly Instruccion[], eleccion: EleccionDeProteccion): PrimerError {
  let verdad = VERDAD_INICIAL;
  let memoria = crearMemoria(eleccion);
  let antes: Instruccion = { tipo: 'terminar' };
  const completo: readonly Instruccion[] = [...programa, { tipo: 'terminar' }];
  for (const una of completo) {
    const juicio = juzgar(verdad, una);
    const { estado, final } = ejecutar(memoria, una, {
      bloque: `${variableDe(una)}${verdad.bloques.length + 1}`,
      propio: verdad.variables[variableDe(una)] ?? null,
    });
    if (juicio.falta !== null || final.clase !== 'sigue') {
      return { falta: juicio.falta, instruccion: una, verdad, final };
    }
    ({ verdad } = juicio);
    memoria = estado;
    antes = una;
  }
  return { falta: null, instruccion: antes, verdad, final: { clase: 'sigue' } };
}

/** Si el acceso que falla toca algún byte que no es de su bloque, esté vivo o no. */
function seSale({ instruccion: suya, verdad }: PrimerError): boolean {
  if (suya.tipo !== 'escribir' && suya.tipo !== 'leer' && suya.tipo !== 'texto' && suya.tipo !== 'enlazar') {
    return false;
  }
  const { desde, bytes, variable: cual } = alcance(suya);
  const bloque = verdad.bloques.find(({ nombre }) => nombre === verdad.variables[cual]);
  return desde < 0 || desde + bytes > (bloque?.bytes ?? 0);
}

/** Las variables que se usan existen siempre: el programa empieza pidiendo las tres. */
const programas = fc
  .array(instruccion, { minLength: 1, maxLength: 12 })
  .map((resto): readonly Instruccion[] => [
    { tipo: 'pedir', variable: 'a', bytes: 16 },
    { tipo: 'pedir', variable: 'b', bytes: 8 },
    { tipo: 'olvidar', variable: 'c' },
    ...resto,
  ]);

const DE_TIEMPO: readonly (Falta | null)[] = ['uso-tras-liberar', 'doble-liberacion'];

describe('el primer error de un programa', () => {
  test.prop([programas])('sin protección no lo dice nadie', (programa) => {
    const { falta, final } = hastaElError(programa, { clase: 'nada' });
    const sinSitio = falta === null && final.clase === 'muere';
    // Un puntero nulo mata el programa, y también salirse del terreno por delante.
    fc.pre(falta !== 'puntero-nulo' && falta !== 'fuera-del-bloque' && !sinSitio);
    expect(final.clase).toBe('sigue');
  });

  test.prop([programas])(
    'AddressSanitizer ve las fugas y los de tiempo que no se salen del bloque',
    (programa) => {
      const suyo = hastaElError(programa, { clase: 'sombra', cuarentena: true });
      const { falta, final } = suyo;
      if (falta === null || falta === 'sin-inicializar' || falta === 'puntero-caducado') {
        expect(final.clase).toBe('sigue');
      } else if (falta === 'puntero-nulo') expect(final).toMatchObject({ aviso: { por: 'no-existe' } });
      // Si se sale puede caer en otro bloque vivo, y entonces la sombra no ve nada raro.
      else if (falta !== 'fuera-del-bloque' && !seSale(suyo)) expect(final.clase).toBe('avisa');
    },
  );

  test.prop([programas])('MemorySanitizer ve las decisiones con bytes sin valor', (programa) => {
    const { falta, final } = hastaElError(programa, { clase: 'valores' });
    if (falta === 'sin-inicializar') {
      expect(final).toMatchObject({ clase: 'avisa', aviso: { por: 'sin-valor' } });
    }
    if (falta === 'puntero-nulo') expect(final).toMatchObject({ aviso: { por: 'no-existe' } });
    if (falta === null || falta === 'doble-liberacion' || falta === 'fuga' || falta === 'puntero-caducado') {
      expect(final.clase).toBe('sigue');
    }
  });

  const escrituras = fc.oneof(
    fc
      .nat({ max: 23 })
      .map((largo): Instruccion => ({ tipo: 'texto', variable: 'a', texto: 'a'.repeat(largo) })),
    fc.tuple(fc.constantFrom<Ancho>(1, 2, 4), fc.nat({ max: 9 })).map(([ancho, lugar]): Instruccion => {
      return { tipo: 'escribir', variable: 'a', desde: lugar * ancho, ancho, valor: 0 };
    }),
    fc.constantFrom(0, 8).map((desde): Instruccion => ({ tipo: 'enlazar', en: 'a', desde, variable: 'a' })),
  );
  test.prop([fc.integer({ min: 1, max: 24 }), fc.array(escrituras, { maxLength: 4 }), fc.nat({ max: 23 })])(
    'un byte del bloque tiene valor para C cuando lo tiene para MemorySanitizer, aunque antes se haya salido',
    (bytes, suyas, desde) => {
      fc.pre(desde < bytes);
      const programa: readonly Instruccion[] = [{ tipo: 'pedir', variable: 'a', bytes }, ...suyas];
      const lectura: Instruccion = { tipo: 'leer', variable: 'a', desde, ancho: 1 };
      let verdad = VERDAD_INICIAL;
      let memoria = crearMemoria({ clase: 'valores' });
      for (const una of programa) {
        ({ estado: memoria } = ejecutar(memoria, una, { bloque: 'a1', propio: 'a1' }));
        ({ verdad } = juzgar(verdad, una));
      }
      const { final } = ejecutar(memoria, lectura, { bloque: 'a1', propio: 'a1' });
      expect(juzgar(verdad, lectura).falta).toBe(final.clase === 'avisa' ? 'sin-inicializar' : null);
    },
  );

  test.prop([programas])('la tabla de generaciones ve los de tiempo, y solo esos', (programa) => {
    const tabla: EleccionDeProteccion = { clase: 'generaciones', bits: 16, retira: true };
    const { falta, final } = hastaElError(programa, tabla);
    fc.pre(!(final.clase === 'niega' && final.porque === 'sin-huecos'));
    if (DE_TIEMPO.includes(falta)) expect(final).toEqual({ clase: 'niega', porque: 'caducado' });
    else if (falta === 'puntero-nulo') expect(final).toEqual({ clase: 'niega', porque: 'nulo' });
    else expect(['sigue', 'muere']).toContain(final.clase);
    if (falta === 'puntero-caducado') expect(final.clase).toBe('sigue');
  });

  test.prop([programas])(
    'una capacidad ve todos los de sitio, y sin revocación ninguno de tiempo',
    (programa) => {
      const suyo = hastaElError(programa, { clase: 'capacidades', barrerCon: null });
      const { falta, final } = suyo;
      // Un puntero mide aquí 16 bytes, así que puede no caber donde en C cabía.
      fc.pre(suyo.instruccion.tipo !== 'enlazar');
      if (falta === 'fuera-del-bloque') {
        expect(final).toMatchObject({ clase: 'avisa', aviso: { por: 'limites' } });
      } else if (falta === 'uso-tras-liberar' && suyo.instruccion.tipo === 'escribir') {
        expect(final.clase).toBe(seSale(suyo) ? 'avisa' : 'sigue');
      } else if (falta === 'doble-liberacion' || falta === 'sin-inicializar') {
        expect(final.clase).toBe('sigue');
      }
    },
  );

  test.prop([programas])(
    'con revocación en cada liberación, una capacidad ve también los de tiempo',
    (programa) => {
      const { falta, final } = hastaElError(programa, { clase: 'capacidades', barrerCon: 0 });
      if (DE_TIEMPO.includes(falta))
        expect(final).toEqual({ clase: 'avisa', aviso: { por: 'sin-etiqueta' } });
    },
  );
});
