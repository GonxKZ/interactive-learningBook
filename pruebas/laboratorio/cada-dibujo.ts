/**
 * Pasa la revisión por el dibujo de cada mesa y de cada instrumento del sitio, sin que nadie tenga que
 * pedirlo: basta con que su `Vista.tsx` esté en su carpeta. Las que aún no tienen dibujo salen como saltadas.
 *
 * Son cientos, y en un solo archivo irían una detrás de otra. Cada `vistas-N.prueba.ts` mira las suyas, y todos a la vez.
 * Para repartirlas entre más basta con añadir otro archivo igual: se cuentan solos.
 */
import { readdirSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IdMotor } from '#dominio/compartido/identificadores.ts';
import { registro } from '#ui/laboratorio/registro.ts';
import { explicarVista } from '#ui/laboratorio/revision/defectos.ts';
import { revisarVista } from '#ui/laboratorio/revision/revisar-vista.ts';
import { cargarVista } from '#ui/laboratorio/vistas.ts';
import { sePrueba } from './afectadas.ts';

/** De una mesa se dibujan cientos de estados, y con la máquina ocupada tarda. */
const PLAZO = 600_000;

const mesas: readonly IdMotor[] = [
  ...[...registro.laboratorios.values()].flatMap((laboratorio) => [...laboratorio.mesas.keys()]),
  ...registro.instrumentos.keys(),
  'ins-muestra',
  'ins-formas',
];

const ARCHIVOS = readdirSync(fileURLToPath(new URL('.', import.meta.url)))
  .filter((archivo) => /^vistas-\d+\.prueba\.ts$/u.test(archivo))
  .sort();

/** Las que le tocan a un archivo. Entre todos los de la lista las tienen todas, y cada una, uno solo. */
export function repartidas<T>(
  todas: readonly T[],
  archivo: string,
  archivos: readonly string[],
): readonly T[] {
  const lugar = archivos.indexOf(archivo);
  if (lugar === -1) throw new Error(`«${archivo}» no está entre los que se reparten los dibujos`);
  return todas.filter((_, cual) => cual % archivos.length === lugar);
}

/** Declara las pruebas de los dibujos que le tocan a quien la llama, que es `import.meta.url`. */
export function mirarDibujos(quien: string): void {
  const mias = repartidas(mesas, basename(fileURLToPath(quien)), ARCHIVOS);
  describe('el dibujo de cada mesa', () => {
    // React avisa por la consola de lo que no puede pintar bien: una lista sin claves, un <p> dentro de otro.
    const avisos = vi.spyOn(console, 'error');
    beforeEach(() => {
      avisos.mockImplementation(() => undefined);
    });
    afterEach(() => {
      avisos.mockReset();
    });

    it.for(mias)('%s enseña lo que dice su motor', { timeout: PLAZO }, async (id, { skip }) => {
      if (!sePrueba(id)) return skip('No puede notar lo que se muta');
      const vista = await cargarVista(id);
      if (vista === null) return skip('Todavía no tiene dibujo');
      expect(explicarVista(revisarVista(vista))).toBe('');
      expect(avisos.mock.calls.map((dicho) => dicho.join(' '))).toEqual([]);
    });
  });
}
