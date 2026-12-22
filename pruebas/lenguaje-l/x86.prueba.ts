import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { analizarRegiones } from '../../src/domain/evidencia/region.ts';
import { comprobar } from '../../src/domain/lenguaje-l/_pruebas/implementaciones.ts';
import { ejecutar, interpretar } from '../../src/domain/lenguaje-l/index.ts';
import { PROGRAMAS_DE_EJEMPLO } from '../../src/domain/lenguaje-l/intermedio/index.ts';
import { ANFITRION, enArchivoDeIr } from './evidencia-de-llvm.ts';
import { EVIDENCIA_DE_X86, enEnsamblador, huellaDeX86 } from './evidencia-de-x86.ts';

const COMPARACION = z.object({ huella: z.string() });
const RESULTADOS = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const leer = (ruta: string): unknown => JSON.parse(readFileSync(ruta, 'utf8'));

describe('el ensamblador del generador del libro', () => {
  const { PHI_DE_SOBRA: fuente } = PROGRAMAS_DE_EJEMPLO;

  it('el del ejemplo es el que da el generador, y escribe lo mismo que el intérprete', async () => {
    const comprobado = comprobar(fuente);
    // La función va en su región, para que un capítulo la enseñe al lado de la de `llc`.
    const ensamblador = `# reparte.l traducido por el generador del libro, sin optimizar.\n${enEnsamblador(
      comprobado,
      [],
    ).replace(/^"f\.reparte":\n(?:.+\n)+/mu, (funcion) => `# region: reparte\n${funcion}# endregion\n`)}`;
    expect(analizarRegiones(ensamblador).errores).toEqual([]);
    expect(analizarRegiones(ensamblador).regiones.size).toBe(1);
    await expect(fuente).toMatchFileSnapshot(`../../${ANFITRION}/reparte.l`);
    await expect(enArchivoDeIr('reparte', fuente)).toMatchFileSnapshot(`../../${ANFITRION}/reparte.ll`);
    await expect(ensamblador).toMatchFileSnapshot(`../../${ANFITRION}/reparte.s`);
    const { pasos } = RESULTADOS.parse(leer(`${ANFITRION}/resultados.json`));
    const { salida } = ejecutar(interpretar, comprobado);
    expect(pasos.find(({ id }) => id === 'reparte')?.salida).toBe(`${salida.join('\n')}\n`);
  });

  it('es el mismo que se comparó con el intérprete', () => {
    const { huella } = COMPARACION.parse(leer(EVIDENCIA_DE_X86));
    expect(huella, 'Ejecuta `node pruebas/lenguaje-l/comparar-con-x86.ts 1000`').toBe(huellaDeX86());
  });
});
