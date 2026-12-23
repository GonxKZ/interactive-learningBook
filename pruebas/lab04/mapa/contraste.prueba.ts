/**
 * La mesa `mapa` contra lo que hicieron GCC y Clang la última vez que se pasó el contraste
 * (`contraste.json`). Aquí no se compila nada: se repiten los mismos archivos, con las mismas semillas.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { SEGMENTOS } from '#dominio/laboratorios/lab04/mapa/colocar.ts';
import { generarArchivo, predecir } from './programas.ts';

const CONTRASTE = z.object({
  semilla: z.number().int(),
  archivos: z.number().int(),
  distintas: z.number().int(),
  gcc: z.string(),
  clang: z.string(),
  zonas: z.record(z.string(), z.string()),
  segmentos: z.record(z.string(), z.array(z.string())),
  medidas: z.record(z.string(), z.array(z.string())),
});
/** De abajo arriba, con los permisos de cada una. Lo mismo que dibuja la mesa. */
const ORDEN =
  'cabeceras:r-- text:r-x rodata:r-- data-rel-ro:r-- data:rw- bss:rw- monton:rw- pila-de-un-hilo:rw- variable-de-un-hilo:rw- pila:rw-';

describe('la mesa mapa frente a GCC y Clang', () => {
  const contraste = CONTRASTE.parse(
    JSON.parse(readFileSync(new URL('contraste.json', import.meta.url), 'utf8')),
  );

  it('se contrastó con las versiones que dice la ficha, y ningún archivo salió distinto', () => {
    expect(contraste.archivos).toBeGreaterThanOrEqual(1000);
    expect(contraste.distintas).toBe(0);
    expect(contraste.gcc).toContain(' 15.');
    expect(contraste.clang).toContain(' 21.');
  });

  it.each(['gcc', 'clang'] as const)(
    '%s: cada objeto cae en la misma sección y en el mismo sitio del marco',
    (compilador) => {
      const medidas = contraste.medidas[compilador] ?? [];
      expect(medidas.length).toBeGreaterThan(20);
      medidas.forEach((medida, indice) => {
        expect(predecir(generarArchivo(contraste.semilla + indice), compilador)).toBe(medida);
      });
    },
  );

  it.each(['gcc', 'clang'])('%s: las zonas del proceso van en el orden que se dibuja', (compilador) => {
    expect(contraste.zonas[compilador]).toBe(`${ORDEN} copias=3 iniciales=7,7 principal=7`);
  });

  it.each(['gcc', 'clang'])('%s: cada segmento lleva las secciones que dice la mesa', (compilador) => {
    expect(contraste.segmentos[compilador]).toEqual(SEGMENTOS.map(({ secciones }) => secciones.join(' ')));
  });
});
