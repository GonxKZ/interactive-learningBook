import { fc, test } from '@fast-check/vitest';
import { describe, expect, vi } from 'vitest';
import { probarAccionesDelLector, probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Acceso, AccionDeBytes, AMano, Linea, Orden } from './estado.ts';
import { mesaDeBytes } from './mesa.ts';
import { motorDeBytes as motor } from './motor.ts';
import { variableDe } from './programa.ts';
import { bitsDe, bytesDe, esEnteroSinSigno, TIPOS, type Tipo } from './tipos.ts';

// Cada paso repasa todas las piezas. En una máquina ocupada, sesenta historias se acercan a los veinte segundos, que es
// el tope de siempre.
vi.setConfig({ testTimeout: 120_000 });
probarMesa(mesaDeBytes, { historias: 60 });

const ordenArb = fc.constantFrom<Orden>('little', 'big');
const tipoArb = fc.constantFrom(...TIPOS);
const accesoArb = fc.constantFrom<Acceso | AMano>('memcpy', 'puntero', 'primero-el-mas', 'primero-el-menos');
const lineaArb = fc.integer({ min: -1, max: 5 });
const sitioArb = fc.integer({ min: -2, max: 17 });

const accionArb: fc.Arbitrary<AccionDeBytes> = fc.oneof(
  { weight: 5, arbitrary: fc.constant<AccionDeBytes>({ tipo: 'paso' }) },
  fc.constant<AccionDeBytes>({ tipo: 'terminar-linea' }),
  fc.constant<AccionDeBytes>({ tipo: 'reiniciar' }),
  fc.record({ tipo: fc.constant<'cambiar-orden'>('cambiar-orden'), orden: ordenArb }),
  fc.record({
    tipo: fc.constant<'escribir'>('escribir'),
    linea: lineaArb,
    texto: fc.oneof(fc.integer().map(String), fc.constantFrom('0x41424344', '1,5', 'NaN', '', 'hola')),
  }),
  fc.record({ tipo: fc.constant<'cambiar-tipo'>('cambiar-tipo'), linea: lineaArb, nuevo: tipoArb }),
  fc.record({ tipo: fc.constant<'mover'>('mover'), linea: lineaArb, en: sitioArb }),
  fc.record({ tipo: fc.constant<'cambiar-acceso'>('cambiar-acceso'), linea: lineaArb, como: accesoArb }),
  fc.record({
    tipo: fc.constant<'alternar-bit'>('alternar-bit'),
    byte: sitioArb,
    bit: fc.integer({ min: -1, max: 8 }),
  }),
  fc.record({ tipo: fc.constant<'mirar'>('mirar'), en: sitioArb }),
);

probarAccionesDelLector(mesaDeBytes, accionArb, { historias: 60 });

/** Un número de un tipo cualquiera y un sitio de la tira donde cabe. */
const guardadoArb = tipoArb.chain((tipo) =>
  fc.record({
    tipo: fc.constant(tipo),
    patron: fc.bigInt({ min: 0n, max: (1n << BigInt(bitsDe(tipo))) - 1n }),
    en: fc.integer({ min: 0, max: 16 - bytesDe(tipo) }),
  }),
);

function leerTras(orden: Orden, lineas: readonly Linea[]): bigint | undefined {
  let estado = motor.iniciar({ direccion: 0x1000, orden, lineas, mirando: 0 });
  for (const _ of lineas) estado = motor.reducir(estado, { tipo: 'terminar-linea' }).estado;
  return variableDe(estado, 'y')?.patron;
}

const guardar = (tipo: Tipo, patron: bigint, en: number): readonly Linea[] => [
  { clase: 'declara', nombre: 'x', tipo, texto: `0x${patron.toString(16)}` },
  { clase: 'guarda', nombre: 'x', en, como: 'memcpy' },
];

describe('el orden de los bytes', () => {
  test.prop([ordenArb, guardadoArb])(
    'la máquina que guarda un número lo recupera igual, sea la que sea',
    (orden, { tipo, patron, en }) => {
      const lee: Linea = { clase: 'lee', nombre: 'y', tipo, en, como: 'memcpy' };
      expect(leerTras(orden, [...guardar(tipo, patron, en), lee])).toBe(patron);
    },
  );

  test.prop([ordenArb, guardadoArb.filter(({ tipo }) => esEnteroSinSigno(tipo))])(
    'pasar al orden de la red y leer a mano da el mismo número en las dos máquinas',
    (orden, { tipo, patron, en }) => {
      const [declara, guarda] = guardar(tipo, patron, en);
      if (declara === undefined || guarda === undefined) throw new Error('faltan líneas');
      const lineas: readonly Linea[] = [
        declara,
        { clase: 'a-red', nombre: 'x' },
        guarda,
        { clase: 'lee', nombre: 'y', tipo, en, como: 'primero-el-mas' },
      ];
      expect(leerTras(orden, lineas)).toBe(patron);
    },
  );
});
