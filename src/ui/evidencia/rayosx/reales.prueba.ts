/** Las radiografías del libro, tal como las guardó `pnpm rayosx`. */
import { describe, expect, it } from 'vitest';
import { evidenciaDePrueba } from '../../../../pruebas/visores/evidencia.ts';
import { prepararRadiografia } from './preparar.ts';
import { recortar } from './tira.ts';

const evidencia = evidenciaDePrueba();
const REALES = [
  'rx-mayor-sin-saltos',
  'rx-dividir-entre-dos',
  'rx-misma-funcion-tres-isa',
  'rx-escribir-en-un-literal',
  'rx-printf-antes-de-fork',
  'rx-llamada-tres-abi',
  'rx-volatile-en-un-bucle',
  'rx-uso-tras-liberar-lee-otro-dueno',
] as const;

describe.each(REALES)('%s', (id) => {
  it('conserva el código y cada línea de cada capa', async () => {
    const [entera, preparada] = await Promise.all([
      evidencia.rayosX(id),
      prepararRadiografia(evidencia, { id }),
    ]);
    const fuente = entera.capas.find(({ profundidad }) => profundidad === 'fuente');
    expect(preparada.codigo.map(({ trozos }) => trozos.map(({ texto }) => texto).join(''))).toEqual(
      fuente?.lineas.map(({ texto }) => texto),
    );
    for (const capa of preparada.capas) {
      const suya = entera.capas.find((una) => una.id === capa.id);
      const limpia = (texto: string): string => texto.replaceAll('\t', '    ').trimEnd();
      expect(capa.lineas.map(({ trozos }) => trozos.map(({ texto }) => texto).join(''))).toEqual(
        suya?.lineas.map(({ texto }) => limpia(texto)),
      );
    }
  });

  it('todos sus trozos se pueden tocar y encienden alguna línea', async () => {
    const { codigo, simbolos, capas } = await prepararRadiografia(evidencia, { id });
    const seTocan = new Set(codigo.flatMap(({ trozos }) => trozos.map(({ simbolo }) => simbolo)));
    for (const lugar of simbolos.keys()) {
      expect(seTocan.has(lugar)).toBe(true);
      expect(capas.some(({ lineas }) => lineas.some(({ enciende }) => enciende.includes(lugar)))).toBe(true);
    }
  });

  it('se imprime con el trozo del que más ha escrito el autor', async () => {
    const { capas, simbolos, inicial } = await prepararRadiografia(evidencia, { id });
    const delAutor = (simbolo: number): number =>
      capas
        .flatMap(({ lineas, procedencia }) =>
          lineas.filter(({ nota }) => nota !== null || procedencia.clase === 'explicada'),
        )
        .filter(({ enciende }) => enciende.includes(simbolo)).length;
    expect(delAutor(inicial)).toBe(Math.max(...simbolos.keys().map(delAutor)));
    expect(capas.some(({ lineas }) => recortar(lineas, inicial).lugares.length > 0)).toBe(true);
  });
});

it('solo enseña las capas que se piden, en su orden, y se queja de la que no existe', async () => {
  const id = 'rx-mayor-sin-saltos';
  const { capas } = await prepararRadiografia(evidencia, { id, capas: ['riscv', 'x86-64'] });
  expect(capas.map((capa) => capa.id)).toEqual(['x86-64', 'riscv']);
  const porProfundidad = await prepararRadiografia(evidencia, { id, capas: ['fuente', 'bytes'] });
  expect(porProfundidad.capas.map((capa) => capa.id)).toEqual(['bytes-x86-64']);
  await expect(prepararRadiografia(evidencia, { id, capas: ['mips'] })).rejects.toThrow(
    'rx-mayor-sin-saltos no tiene la capa «mips»',
  );
});
