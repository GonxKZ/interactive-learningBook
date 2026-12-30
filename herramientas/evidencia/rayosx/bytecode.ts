/** Las instrucciones de una máquina que no existe en silicio: el bytecode de CPython y el de la máquina virtual de Java. */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import type { LineaDeCapa } from '#dominio/evidencia/evidencia.ts';
import { tramoEnBytes } from '#dominio/evidencia/posiciones.ts';
import { enElTaller, NoSePuedeRadiografiar } from './compilar.ts';
import type { Taller } from './compilar.ts';

const CPYTHON = fileURLToPath(new URL('cpython.py', import.meta.url));

const deCPython = z.array(
  z.strictObject({
    texto: z.string(),
    origenes: z.array(z.tuple([z.int(), z.int(), z.int(), z.int()])),
  }),
);

/** Lo que escribe «python3 -m dis», con el sitio que CPython guarda de cada instrucción. */
export function capaDeCPython(
  taller: Taller,
  { python, completa }: { readonly python: string; readonly completa: string },
  archivo: string,
  codigo: string,
): Promise<readonly Pick<LineaDeCapa, 'texto' | 'origenes'>[]> {
  return enElTaller(taller, async (ejecutar, ruta) => {
    await writeFile(ruta('cpython.py'), await readFile(CPYTHON));
    // El módulo «dis» de la orden y el del guion son el mismo: si el archivo no compila, lo dice la orden.
    await ejecutar(
      `${completa} > /dev/null\n${python} -I $T/cpython.py ${archivo} $T/bytecode.json`,
      `«${completa}»`,
    );
    const tramo = tramoEnBytes(codigo);
    return deCPython
      .parse(JSON.parse(await readFile(ruta('bytecode.json'), 'utf8')))
      .map(({ texto, origenes }) => ({
        texto,
        origenes: origenes.map((sitio) => {
          const suyo = tramo(sitio);
          if (suyo === null) {
            throw new NoSePuedeRadiografiar(
              `CPython sitúa «${texto.trim()}» en ${sitio.join(':')}, que no está en ${archivo}`,
            );
          }
          return suyo;
        }),
      }));
  });
}
