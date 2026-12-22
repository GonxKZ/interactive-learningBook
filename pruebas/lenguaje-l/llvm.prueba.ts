import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { analizarRegiones } from '../../src/domain/evidencia/region.ts';
import { comprobar } from '../../src/domain/lenguaje-l/_pruebas/implementaciones.ts';
import {
  PRELUDIO_DE_IR,
  PROGRAMAS,
  ejecutar,
  emitirIr,
  escribirFuncionDeIr,
  escribirModuloDeIr,
  interpretar,
} from '../../src/domain/lenguaje-l/index.ts';
import { ANFITRION, EVIDENCIA, huellaDelEmisor } from './evidencia-de-llvm.ts';

const EJEMPLOS = {
  hola: PROGRAMAS.HOLA,
  contador: PROGRAMAS.CONTADOR,
  reglas: PROGRAMAS.REGLAS,
  desborda: PROGRAMAS.DESBORDA,
  justo: PROGRAMAS.PRESUPUESTO_JUSTO,
  agotado: PROGRAMAS.PRESUPUESTO_AGOTADO,
};

const RESULTADOS = z.object({
  pasos: z.array(z.object({ id: z.string(), salida: z.string(), errores: z.string() })),
});
const COMPARACION = z.object({ huella: z.string() });
const leer = (ruta: string): unknown => JSON.parse(readFileSync(ruta, 'utf8'));

/** El módulo listo para compilar, con cada función en su región para que un capítulo pueda enseñarla suelta. */
function enArchivo(nombre: string, fuente: string): string {
  const modulo = emitirIr(comprobar(fuente));
  const conRegiones = modulo.funciones.reduce((texto, funcion) => {
    const escrita = escribirFuncionDeIr(funcion);
    return texto.replace(
      escrita,
      `; region: ${funcion.nombre.slice(3).replaceAll('.', '-')}\n${escrita}\n; endregion`,
    );
  }, escribirModuloDeIr(modulo));
  return `; ${nombre}.l traducido a LLVM IR.\n\n${PRELUDIO_DE_IR}\n\n${conRegiones}\n`;
}

describe('los programas de L que se compilan con LLVM', () => {
  it.each(Object.entries(EJEMPLOS))(
    '%s es el de siempre y su IR es el que da el emisor',
    async (nombre, fuente) => {
      await expect(fuente).toMatchFileSnapshot(`../../${ANFITRION}/${nombre}.l`);
      const ir = enArchivo(nombre, fuente);
      expect(analizarRegiones(ir).errores).toEqual([]);
      await expect(ir).toMatchFileSnapshot(`../../${ANFITRION}/${nombre}.ll`);
    },
  );

  it('escriben lo mismo que el intérprete', () => {
    const { pasos } = RESULTADOS.parse(leer(`${ANFITRION}/resultados.json`));
    const vistos = Object.entries(EJEMPLOS).map(([nombre, fuente]) => {
      if (nombre === 'reglas') return nombre;
      const { salida, fallo } = ejecutar(interpretar, comprobar(fuente));
      const paso = pasos.find(({ id }) => id === nombre);
      expect(paso?.salida).toBe(salida.map((linea) => `${linea}\n`).join(''));
      if (fallo !== null) {
        const { linea, columna } = fallo.sitio;
        expect(paso?.errores).toBe(`${fallo.clase} en la línea ${linea}, columna ${columna}\n`);
      }
      return nombre;
    });
    expect(vistos).toHaveLength(6);
  });

  it('la comparación con programas al azar se hizo con este emisor y este anfitrión', () => {
    const { huella } = COMPARACION.parse(leer(EVIDENCIA));
    expect(huella, 'Ejecuta `node pruebas/lenguaje-l/comparar-con-llvm.ts 1000`').toBe(huellaDelEmisor());
  });
});
