import { describe, expect, it } from 'vitest';
import { analizarMarcado } from '../texto/marcado.ts';
import { CATALOGO } from './_pruebas/catalogo.ts';
import { analizar } from './analisis.ts';
import { aplicarArreglo, escribirError } from './errores.ts';

/** Los programas enormes del catálogo no aportan nada al leerlo. */
const recortado = (texto: string): string => (texto.length > 2000 ? `${texto.slice(0, 60)}…` : texto);

describe('cada error de L', () => {
  it.each(CATALOGO)('$codigo: $fuente', ({ codigo, fuente, arreglado }) => {
    const { texto, errores, comprobado } = analizar(fuente);
    expect(comprobado).toBeNull();
    expect(errores.map((error) => error.codigo)).toEqual([codigo]);
    const [error] = errores;
    const arreglo = error?.arreglo ?? null;
    expect(arreglo === null ? null : aplicarArreglo(texto, arreglo)).toBe(arreglado);
    for (const frase of [error?.mensaje, error?.motivo, error?.sugerencia, error?.relacionado?.texto]) {
      expect(analizarMarcado(frase ?? 'nada').errores).toEqual([]);
    }
  });

  it.each(CATALOGO.filter(({ arreglado }) => arreglado !== null))(
    'el arreglo de $codigo quita el error: $fuente',
    ({ codigo, arreglado }) => {
      const quedan = analizar(arreglado ?? '').errores.map((error) => error.codigo);
      expect(quedan).not.toContain(codigo);
    },
  );

  it('dice siempre lo mismo que cuando se revisó', async () => {
    const todos = CATALOGO.map(({ fuente }) => {
      const { texto, errores } = analizar(fuente);
      return errores.map((error) => {
        const arreglo = error.arreglo === null ? '' : `\n[${error.arreglo.rotulo}]`;
        return recortado(`(${error.codigo}) ${escribirError(texto, error)}${arreglo}`);
      });
    });
    await expect(`${todos.flat().join('\n\n')}\n`).toMatchFileSnapshot('_pruebas/errores.txt');
  });
});
