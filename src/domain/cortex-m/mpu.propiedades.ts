import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { defectosDeRegion, juzgar, PERMISOS, primeraProhibida } from './mpu.ts';

const region = fc
  .record({
    numero: fc.integer({ min: 0, max: 7 }),
    exponente: fc.integer({ min: 5, max: 13 }),
    lugar: fc.nat({ max: 255 }),
    permiso: fc.constantFrom(...PERMISOS),
    ejecutable: fc.boolean(),
  })
  .map(({ numero, exponente, lugar, permiso, ejecutable }) => ({
    numero,
    base: 0x20000000 + (lugar % 2 ** (13 - exponente)) * 2 ** exponente,
    tamano: 2 ** exponente,
    permiso,
    ejecutable,
  }));

const configuracion = fc.record({
  activa: fc.boolean(),
  fondo: fc.boolean(),
  regiones: fc.uniqueArray(region, { selector: ({ numero }) => numero, maxLength: 8 }),
});
const clase = fc.constantFrom('leer' as const, 'escribir' as const, 'ejecutar' as const);
const direccion = fc.integer({ min: 0x1ffffe00, max: 0x20002200 });

describe('la MPU', () => {
  test.prop([region])('las regiones que usan estas pruebas están bien escritas', (una) => {
    expect(defectosDeRegion(una)).toEqual([]);
  });

  test.prop([configuracion, direccion, clase, fc.boolean()])(
    'manda la región de número más alto entre las que contienen la dirección',
    (c, d, que, privilegiado) => {
      const { decide } = juzgar(c, { clase: que, direccion: d, privilegiado });
      const suyas = c.regiones.filter(({ base, tamano }) => base <= d && d < base + tamano);
      if (!c.activa) expect(decide).toEqual({ quien: 'mapa' });
      else if (suyas.length === 0) expect(decide.quien).toBe(c.fondo && privilegiado ? 'fondo' : 'nadie');
      else
        expect(decide).toEqual({ quien: 'region', numero: Math.max(...suyas.map(({ numero }) => numero)) });
    },
  );

  test.prop([configuracion, direccion, clase])(
    'quien no tiene privilegios no puede hacer nada que no pueda hacer quien los tiene',
    (c, d, que) => {
      if (juzgar(c, { clase: que, direccion: d, privilegiado: false }).permitido) {
        expect(juzgar(c, { clase: que, direccion: d, privilegiado: true }).permitido).toBe(true);
      }
    },
  );

  test.prop([configuracion, direccion, fc.nat({ max: 300 }), clase])(
    'la primera prohibida de un tramo es la que saldría mirando sus direcciones una a una',
    (c, desde, cuantos, que) => {
      const una = Array.from({ length: cuantos }, (_, i) => desde + i).find(
        (d) => !juzgar(c, { clase: que, direccion: d, privilegiado: true }).permitido,
      );
      expect(primeraProhibida(c, que, desde, cuantos)).toBe(una ?? null);
    },
  );
});
