import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { crearCache, recorrer } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { ConfiguracionDeCache, Nivel, NivelDeAbajo } from '#dominio/laboratorios/lab02/comun/cache.ts';
import { mesaDeLaCurva } from './instrumento.ts';
import { TAMANOS, direccionDeLinea, medidaDe, motor } from './motor.ts';
import type { Accion, Cache, Configuracion } from './motor.ts';

const potencia = (desde: number, hasta: number): fc.Arbitrary<number> =>
  fc.integer({ min: desde, max: hasta }).map((exponente) => 2 ** exponente);

const cache: fc.Arbitrary<Cache> = fc.record({
  kib: potencia(2, 5),
  vias: potencia(0, 3),
  ciclos: fc.integer({ min: 1, max: 60 }),
});

const nivel = fc.integer({ min: 0, max: 3 });
const pagina = fc.constantFrom<Configuracion['pagina']>(4, 2048);

probarAccionesDelLector(
  mesaDeLaCurva,
  fc.oneof(
    fc.constantFrom(...TAMANOS, 5).map((kib): Accion => ({ tipo: 'medir', kib })),
    fc.record({ nivel, cache }).map((resto): Accion => ({ tipo: 'poner-cache', ...resto })),
    nivel.map((cual): Accion => ({ tipo: 'quitar-cache', nivel: cual })),
    pagina.map((kib): Accion => ({ tipo: 'poner-pagina', kib })),
    fc.integer({ min: 0, max: 400 }).map((ciclos): Accion => ({ tipo: 'poner-memoria', ciclos })),
    fc
      .option(fc.record({ entradas: fc.nat({ max: 100 }), ciclos: fc.nat({ max: 30 }) }))
      .map((tlb): Accion => ({ tipo: 'poner-tlb', tlb })),
  ),
);

const maquinas: fc.Arbitrary<Configuracion> = fc.record({
  caches: fc.array(cache, { minLength: 1, maxLength: 3 }),
  memoria: fc.integer({ min: 61, max: 400 }),
  tlb: fc.constant(null),
  pagina,
  semilla: fc.nat({ max: 1_000_000 }),
});

/** La misma máquina, para el motor de caché de los laboratorios. */
function paraElLaboratorio({ caches }: Configuracion): ConfiguracionDeCache {
  const [primera, ...resto] = caches.map(({ kib, vias }, cual): Nivel => ({
    nombre: `L${cual + 1}`,
    bytes: kib * 1024,
    vias,
    bytesPorLinea: 64,
    reemplazo: 'lru',
    escritura: 'diferida',
    reservaEnEscritura: true,
  }));
  if (primera === undefined) throw new Error('Una máquina tiene al menos una caché.');
  const abajo = resto.map((una): NivelDeAbajo => ({ ...una, inclusion: 'no-inclusiva' }));
  return { niveles: [primera, ...abajo], semilla: 1, clasificar: false };
}

test.prop([maquinas, potencia(2, 6)], { numRuns: 60 })(
  'la cuenta por conjuntos da lo mismo que recorrer la lista con el motor de caché',
  (maquina, kib) => {
    const configuracion = paraElLaboratorio(maquina);
    const vuelta = Array.from({ length: kib * 16 }, (_, linea) => ({
      tipo: 'lectura' as const,
      direccion: direccionDeLinea(maquina, linea),
      bytes: 8,
    }));
    // Las primeras vueltas llenan las cachés. Se cuenta otra más, cuando ya se repite siempre lo mismo.
    const caliente = recorrer(configuracion, crearCache(configuracion), [...vuelta, ...vuelta, ...vuelta]);
    const servidas = [...maquina.caches.map(() => 0), 0];
    for (const { lineas } of recorrer(configuracion, caliente.estado, vuelta).ocurridos)
      for (const { desde } of lineas) {
        const piso = desde === 'memoria' ? maquina.caches.length : desde;
        servidas[piso] = (servidas[piso] ?? 0) + 1;
      }
    const { estado } = motor.reducir(motor.iniciar(maquina), { tipo: 'medir', kib });
    expect(medidaDe(estado, kib)?.servidas).toEqual(servidas);
  },
);

test.prop([maquinas, potencia(2, 12)], { numRuns: 60 })(
  'dos líneas de la lista no comparten dirección',
  (maquina, kib) => {
    const direcciones = Array.from({ length: kib * 16 }, (_, linea) => direccionDeLinea(maquina, linea));
    expect(new Set(direcciones).size).toBe(direcciones.length);
  },
);
