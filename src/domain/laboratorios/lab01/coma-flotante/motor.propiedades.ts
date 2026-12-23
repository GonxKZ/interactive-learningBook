import { fc, test } from '@fast-check/vitest';
import { describe, expect, vi } from 'vitest';
import { probarAccionesDelLector, probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Operacion } from '../comun/camino.ts';
import { decodificar, FORMATOS, MODOS, valorDe } from '../comun/flotante.ts';
import { racional, compararRacionales } from '../comun/racional.ts';
import type { AccionDeFlotante, ConfiguracionDeFlotante, Linea } from './estado.ts';
import { mesaDeFlotante } from './mesa.ts';
import { motorDeFlotante as motor } from './motor.ts';
import { bitsDe } from './programa.ts';

// Cada estado se examina entero, con decimales de cientos de cifras. En una máquina ocupada, cincuenta historias
// tardan unos veinte segundos, que es el tope de siempre.
vi.setConfig({ testTimeout: 120_000 });
probarMesa(mesaDeFlotante, { historias: 50 });

const OPERACIONES: readonly Operacion[] = ['sumar', 'restar', 'multiplicar', 'dividir'];
const NOMBRES = ['a', 'b', 'c', 's', '1', 'g', 'no-existe'];

const accionArb: fc.Arbitrary<AccionDeFlotante> = fc.oneof(
  { weight: 4, arbitrary: fc.constant<AccionDeFlotante>({ tipo: 'paso' }) },
  fc.constant<AccionDeFlotante>({ tipo: 'terminar-linea' }),
  fc.constant<AccionDeFlotante>({ tipo: 'reiniciar' }),
  fc.record({
    tipo: fc.constant<'escribir'>('escribir'),
    nombre: fc.constantFrom(...NOMBRES),
    texto: fc.oneof(
      fc.double().map(String),
      fc.constantFrom('1/3', '0x7f7fffff', 'inf', '-inf', 'NaN', '-0', '1e-45', '', 'hola', '0,1'),
    ),
  }),
  fc.record({
    tipo: fc.constant<'alternar-bit'>('alternar-bit'),
    nombre: fc.constantFrom(...NOMBRES),
    posicion: fc.integer({ min: -2, max: 66 }),
  }),
  fc.record({
    tipo: fc.constant<'cambiar-operacion'>('cambiar-operacion'),
    linea: fc.integer({ min: -1, max: 9 }),
    operacion: fc.constantFrom(...OPERACIONES),
  }),
  fc.record({ tipo: fc.constant<'cambiar-modo'>('cambiar-modo'), modo: fc.constantFrom(...MODOS) }),
  fc.record({
    tipo: fc.constant<'cambiar-subnormales'>('cambiar-subnormales'),
    subnormales: fc.boolean(),
  }),
);

probarAccionesDelLector(mesaDeFlotante, accionArb, { historias: 50 });

/** Los bits de un número de JavaScript, como `double` o ya convertido en `float`. */
function bitsDeJavaScript(valor: number, formato: 'binary32' | 'binary64'): bigint {
  const vista = new DataView(new ArrayBuffer(8));
  if (formato === 'binary64') {
    vista.setFloat64(0, valor);
    return vista.getBigUint64(0);
  }
  vista.setFloat32(0, valor);
  return BigInt(vista.getUint32(0));
}

const CUENTAS: Readonly<Record<Operacion, (a: number, b: number) => number>> = {
  sumar: (a, b) => a + b,
  restar: (a, b) => a - b,
  multiplicar: (a, b) => a * b,
  dividir: (a, b) => a / b,
};

const VARIABLES = ['a', 'b', 'c', 'd'];

const lineaArb: fc.Arbitrary<Linea> = fc.oneof(
  {
    weight: 4,
    arbitrary: fc.record({
      clase: fc.constant<'cuenta'>('cuenta'),
      en: fc.constantFrom(...VARIABLES),
      operacion: fc.constantFrom(...OPERACIONES),
      a: fc.constantFrom(...VARIABLES),
      b: fc.constantFrom(...VARIABLES),
    }),
  },
  fc.record({
    clase: fc.constant<'copia'>('copia'),
    en: fc.constantFrom(...VARIABLES),
    de: fc.constantFrom(...VARIABLES),
  }),
  fc.record({
    clase: fc.constant<'compara'>('compara'),
    a: fc.constantFrom(...VARIABLES),
    b: fc.constantFrom(...VARIABLES),
  }),
);

const numeroArb = fc.oneof(
  fc.double({ noNaN: true }),
  fc.float({ noNaN: true }),
  fc.integer({ min: -40, max: 40 }).map((n) => n / 10),
);

describe('un programa entero da lo mismo que en JavaScript', () => {
  test.prop(
    [
      fc.constantFrom('binary32' as const, 'binary64' as const),
      fc.tuple(numeroArb, numeroArb, numeroArb, numeroArb),
      fc.array(lineaArb, { minLength: 1, maxLength: 12 }),
      fc.boolean(),
    ],
    { numRuns: 100 },
  )('bit a bit, línea a línea, y también las comparaciones', (formato, valores, lineas, porDentro) => {
    const f = FORMATOS[formato];
    const enSuTipo = (valor: number): number => (formato === 'binary32' ? Math.fround(valor) : valor);
    const memoria = new Map(VARIABLES.map((nombre, i) => [nombre, enSuTipo(valores[i] ?? 0)]));
    const configuracion: ConfiguracionDeFlotante = {
      formato,
      modo: 'al-par',
      subnormales: true,
      porDentro,
      // El número entero, con todas sus cifras o sus bits: aquí no se prueba leer decimales.
      datos: VARIABLES.map((nombre) => ({
        nombre,
        texto: `0x${bitsDeJavaScript(memoria.get(nombre) ?? 0, formato).toString(16)}`,
      })),
      lineas,
    };
    let estado = motor.iniciar(configuracion);
    const leer = (nombre: string): number => memoria.get(nombre) ?? Number.NaN;
    for (const [numero, linea] of lineas.entries()) {
      estado = motor.reducir(estado, { tipo: 'terminar-linea' }).estado;
      expect(estado.linea).toBe(numero + 1);
      if (linea.clase === 'compara') {
        expect(estado.respuestas[numero]).toBe(leer(linea.a) === leer(linea.b));
      } else if (linea.clase !== 'siguiente') {
        const nuevo =
          linea.clase === 'copia' ? leer(linea.de) : CUENTAS[linea.operacion](leer(linea.a), leer(linea.b));
        memoria.set(linea.en, enSuTipo(nuevo));
        const guardado = bitsDe(estado, linea.en);
        // JavaScript no dice qué bits tiene un NaN; los del motor están contrastados con el procesador.
        if (Number.isNaN(nuevo)) expect(decodificar(f, guardado).clase).toBe('nan');
        else expect(guardado).toBe(bitsDeJavaScript(leer(linea.en), formato));
      }
    }
    expect(motor.siguiente(estado)).toBeNull();
  });
});

describe('lo que valdría sin redondear', () => {
  test.prop([fc.array(fc.integer({ min: -999, max: 999 }), { minLength: 2, maxLength: 9 })])(
    'es la suma exacta de lo que se escribió, vaya como vaya la cuenta en 8 bits',
    (decimas) => {
      const nombres = decimas.map((_, i) => `n${i}`);
      const lineas = nombres.slice(1).map((nombre, i): Linea => ({
        clase: 'cuenta',
        en: 's',
        operacion: 'sumar',
        a: i === 0 ? 'n0' : 's',
        b: nombre,
      }));
      let estado = motor.iniciar({
        formato: 'ocho-bits',
        modo: 'al-par',
        subnormales: true,
        porDentro: false,
        datos: decimas.map((valor, i) => ({ nombre: `n${i}`, texto: `${valor}/10` })),
        lineas,
      });
      for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
        estado = motor.reducir(estado, accion).estado;
      const suma = estado.variables.find(({ nombre }) => nombre === 's');
      const exacta = racional(BigInt(decimas.reduce((a, b) => a + b, 0)), 10n);
      const finita =
        suma?.patron !== undefined &&
        suma.patron !== null &&
        valorDe(FORMATOS['ocho-bits'], suma.patron) !== null;
      if (finita) expect(suma.exacto === null ? null : compararRacionales(suma.exacto, exacta)).toBe(0);
    },
  );
});
