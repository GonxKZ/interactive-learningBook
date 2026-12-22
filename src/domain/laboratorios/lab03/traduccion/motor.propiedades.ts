/**
 * Lo que se cumple siempre, haga lo que haga el lector: el contrato entero y que ningún atajo cambia
 * adónde lleva una dirección.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { revisarRecorrido, type Decision } from '#aplicacion/laboratorio/revision.ts';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { IDS_DE_ARQUITECTURA } from './arquitecturas.ts';
import { mesaDeTraduccion } from './mesa.ts';
import { montar } from './montar.ts';
import {
  configurar,
  motorDeTraduccion as motor,
  type AccionDeTraduccion,
  type ConfiguracionDeTraduccion,
  type EstadoDeTraduccion,
  type Orden,
} from './motor.ts';

const X = 0x7f3a_1234_5678n;
const direcciones = fc.oneof(
  {
    weight: 4,
    arbitrary: fc.constantFrom(
      X,
      X + 4096n,
      0x40_1000n,
      0x5600_0000_2678n,
      0x7f3a_1240_0000n,
      0xffff_8880_0000_0000n,
    ),
  },
  { weight: 1, arbitrary: fc.bigInt({ min: -1n, max: 1n << 64n }) },
);
const nucleos = fc.integer({ min: -1, max: 2 });
const nombres = fc.constantFrom('A', 'B', 'Z');
const ordenes: fc.Arbitrary<Orden> = fc.oneof(
  {
    weight: 4,
    arbitrary: fc.record({
      tipo: fc.constant('acceder' as const),
      nucleo: nucleos,
      direccion: direcciones,
      clase: fc.constantFrom('leer', 'escribir', 'ejecutar'),
      modo: fc.constantFrom('usuario', 'supervisor'),
    }),
  },
  fc.record({ tipo: fc.constant('cambiar-de-proceso' as const), nucleo: nucleos, proceso: nombres }),
  fc.record({ tipo: fc.constant('quitar' as const), nucleo: nucleos, direccion: direcciones }),
  fc.record({
    tipo: fc.constant('dar' as const),
    nucleo: nucleos,
    proceso: nombres,
    direccion: direcciones,
    marco: fc.constantFrom(0xabc, 0x5de, 0xd),
    contenido: fc.constant('algo'),
  }),
  fc.record({ tipo: fc.constant('vaciar' as const), nucleo: nucleos }),
);
const acciones: fc.Arbitrary<AccionDeTraduccion> = fc.oneof(
  { weight: 6, arbitrary: fc.record({ tipo: fc.constant('paso' as const), nucleo: nucleos }) },
  { weight: 1, arbitrary: fc.record({ tipo: fc.constant('orden-entera' as const), nucleo: nucleos }) },
  { weight: 2, arbitrary: fc.record({ tipo: fc.constant('atender-aviso' as const), nucleo: nucleos }) },
  { weight: 3, arbitrary: fc.record({ tipo: fc.constant('mandar' as const), orden: ordenes }) },
  {
    weight: 1,
    arbitrary: fc.record({ tipo: fc.constant('escribir-direccion' as const), direccion: direcciones }),
  },
  {
    weight: 1,
    arbitrary: fc.record({
      tipo: fc.constant('cambiar-bit' as const),
      bit: fc.integer({ min: -1, max: 64 }),
    }),
  },
  {
    weight: 1,
    arbitrary: fc.record({
      tipo: fc.constant('cambiar-bit-de-linea' as const),
      marco: fc.constantFrom(0x1000, 0x1001, 0x1002, 0x1003, 0x77),
      linea: fc.constantFrom(145, 232, 254, 325, 512),
      bit: fc.integer({ min: -1, max: 64 }),
    }),
  },
);

probarAccionesDelLector(mesaDeTraduccion, acciones);

/** Lo que han encontrado antes las historias al azar, para que se compruebe siempre y en todas las escenas. */
describe('casos que ya fallaron una vez', () => {
  const HISTORIAS_DE_LA_MESA = mesaDeTraduccion.escenarios.length * 2;
  it.each<readonly [string, readonly Decision<AccionDeTraduccion>[]]>([
    [
      'una excepción olvida en el mismo paso las tablas que se acaban de apuntar',
      [
        {
          tipo: 'propia',
          accion: {
            tipo: 'mandar',
            orden: { tipo: 'acceder', nucleo: 0, direccion: X, clase: 'leer', modo: 'usuario' },
          },
        },
        { tipo: 'piloto' },
      ],
    ],
  ])('%s', (_, decisiones) => {
    for (let historia = 0; historia < HISTORIAS_DE_LA_MESA; historia += 1)
      expect(revisarRecorrido(mesaDeTraduccion, historia, decisiones)).toEqual([]);
  });
});

function hastaElFinal(configuracion: ConfiguracionDeTraduccion): EstadoDeTraduccion {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    estado = motor.reducir(estado, accion).estado;
  }
  return estado;
}

describe('los atajos ahorran lecturas y no cambian nada más', () => {
  const PAGINAS = [0x0n, 0x1000n, 0x20_0000n, 0x4000_0000n, 0x4000_1000n, 0x12_3456_7000n];
  const paginas = fc.uniqueArray(
    fc.record({
      cual: fc.nat({ max: PAGINAS.length - 1 }),
      usuario: fc.boolean(),
      escribir: fc.boolean(),
      ejecutar: fc.boolean(),
    }),
    { selector: ({ cual }) => cual, minLength: 1 },
  );
  const guion = fc.array(
    fc.oneof(
      {
        weight: 5,
        arbitrary: fc.record({
          tipo: fc.constant('acceder' as const),
          nucleo: fc.constant(0),
          direccion: fc.constantFrom(...PAGINAS.map((pagina) => pagina + 8n)),
          clase: fc.constantFrom('leer', 'escribir', 'ejecutar'),
          modo: fc.constantFrom('usuario', 'supervisor'),
        }),
      },
      {
        weight: 1,
        arbitrary: fc.record({
          tipo: fc.constant('cambiar-de-proceso' as const),
          nucleo: fc.constant(0),
          proceso: fc.constantFrom('A', 'B'),
        }),
      },
    ),
    { maxLength: 25 },
  );
  const tamanos = fc.record({
    tlb1: fc.nat({ max: 3 }),
    tlb2: fc.nat({ max: 5 }),
    cacheDeNiveles: fc.nat({ max: 5 }),
    conIdentificador: fc.boolean(),
  });
  test.prop([fc.constantFrom(...IDS_DE_ARQUITECTURA), paginas, paginas, guion, tamanos], {
    numRuns: casos(300),
  })(
    'con TLB y sin ella, cada acceso acaba igual y las tablas quedan iguales',
    (arquitectura, deA, deB, ordenesDelGuion, atajos) => {
      const proceso = (nombre: string, identificador: number, suyas: typeof deA) => ({
        nombre,
        identificador,
        paginas: suyas.map(({ cual, ...resto }) => ({
          direccion: PAGINAS[cual] ?? 0n,
          marco: identificador * 16 + cual,
          contenido: `${nombre} ${cual}`,
          ...resto,
        })),
      });
      const montado = montar(arquitectura, [proceso('A', 1, deA), proceso('B', 2, deB)]);
      const base = { ...montado, nucleos: ['A'], guion: ordenesDelGuion };
      const con = hastaElFinal(configurar({ ...base, ...atajos }));
      const sin = hastaElFinal(configurar({ ...base, tlb1: 0, tlb2: 0, cacheDeNiveles: 0 }));
      const loQuePaso = (estado: EstadoDeTraduccion) =>
        estado.hechos.map(({ fisica, contenido, fallo }) => [fisica, contenido, fallo]);
      expect(loQuePaso(con)).toEqual(loQuePaso(sin));
      expect(con.tablas).toEqual(sin.tablas);
      expect(con.cuentas.lecturasDeTablas).toBeLessThanOrEqual(sin.cuentas.lecturasDeTablas);
    },
  );
});
