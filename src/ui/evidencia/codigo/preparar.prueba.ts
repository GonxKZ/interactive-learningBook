import { describe, expect, it } from 'vitest';
import { evidenciaDePrueba } from '../../../../pruebas/visores/evidencia.ts';
import { prepararCodigo } from './preparar.ts';
import type { LineaPreparada } from './preparar.ts';

const evidencia = evidenciaDePrueba();
const textoDe = (linea: LineaPreparada | undefined): string =>
  (linea?.trozos ?? []).map(({ texto }) => texto).join('');

describe('un fragmento de código listo para pintar', () => {
  it('una región sin marcas, con los números del archivo y sin la sangría que comparten', async () => {
    const codigo = await prepararCodigo(evidencia, {
      ejemplo: 'muestras/lista',
      archivo: 'lista.c',
      region: 'recorrer',
    });
    expect(codigo.lineas.map(({ numero }) => numero)).toEqual([30, 31, 32, 33]);
    expect(codigo.lineas.map(textoDe)).toEqual([
      'for (struct nodo *p = lista; p != NULL; p = p->siguiente) {',
      '    printf("%d ", p->valor);',
      '}',
      'printf("\\n");',
    ]);
    expect(codigo.texto).toBe(codigo.lineas.map(textoDe).join('\n') + '\n');
    expect(codigo).toMatchObject({
      titulo: 'Una lista enlazada que crece por delante',
      archivo: 'lista.c',
      region: 'recorrer',
      lenguaje: 'c',
      digitos: 2,
      columnas: 59,
      fecha: '16 de diciembre de 2026',
    });
    expect(codigo.pasos.map(({ id }) => id)).toEqual(['compilar']);
  });

  it('resalta y numera llamadas contando desde la primera línea del trozo', async () => {
    const codigo = await prepararCodigo(evidencia, {
      ejemplo: 'muestras/lista',
      archivo: 'lista.c',
      region: 'anadir',
      resalta: '2, 8',
      llamadas: ['malloc(sizeof', 9],
    });
    expect(codigo.lineas.filter(({ resaltada }) => resaltada).map(({ numero }) => numero)).toEqual([12, 18]);
    expect(
      codigo.lineas.filter(({ llamada }) => llamada !== null).map(({ numero, llamada }) => [numero, llamada]),
    ).toEqual([
      [12, 1],
      [19, 2],
    ]);
    expect(codigo.lineas.every(({ cambio }) => cambio === 'igual')).toBe(true);
  });

  it('el archivo entero, si no se pide región', async () => {
    const codigo = await prepararCodigo(evidencia, { ejemplo: 'muestras/lista', archivo: 'lista.c' });
    expect(codigo.lineas).toHaveLength(44 - 6);
    expect(codigo.region).toBeNull();
    expect(codigo.lineas[0]?.trozos).toContainEqual({ texto: '#include', clase: 'clave', marcado: false });
  });

  it('compara dos versiones de la misma región y señala la palabra nueva', async () => {
    const codigo = await prepararCodigo(evidencia, {
      ejemplo: 'muestras/dos-versiones',
      archivo: 'recuerda.c',
      compara: 'olvida.c',
      region: 'siguiente',
    });
    expect(codigo.lineas.map(({ numero, cambio }) => `${cambio} ${numero}`)).toEqual([
      'igual 4',
      'quitada 5',
      'anadida 5',
      'igual 6',
      'igual 7',
      'igual 8',
    ]);
    const anadida = codigo.lineas[2];
    const marcado = anadida?.trozos.filter(({ marcado }) => marcado);
    expect(marcado?.map(({ texto }) => texto).join('')).toBe('static ');
    expect(marcado?.[0]?.clase).toBe('clave');
    expect(textoDe(anadida)).toBe('    static int contador = 0;');
    expect(codigo.compara).toBe('olvida.c');
    // Se copia la versión nueva, que es la que se enseña.
    expect(codigo.texto).toContain('static int contador');
    expect(codigo.texto).not.toMatch(/^ {4}int contador/mu);
  });
});

describe('lo que el autor puede escribir mal', () => {
  it('un ejemplo o un archivo que no existen', async () => {
    await expect(prepararCodigo(evidencia, { ejemplo: 'lista', archivo: 'lista.c' })).rejects.toThrow(
      /«lista».*capitulo\/nombre/u,
    );
    await expect(
      prepararCodigo(evidencia, { ejemplo: 'muestras/lista', archivo: 'lista.h' }),
    ).rejects.toThrow(/muestras\/lista no tiene «lista.h».*lista\.c/u);
  });

  it('una región, unas líneas o unas llamadas que no encajan, diciendo en qué archivo', async () => {
    await expect(
      prepararCodigo(evidencia, { ejemplo: 'muestras/lista', archivo: 'lista.c', region: 'borrar' }),
    ).rejects.toThrow(/lista\.c.*«borrar».*anadir, liberar, recorrer/u);
    await expect(
      prepararCodigo(evidencia, {
        ejemplo: 'muestras/lista',
        archivo: 'lista.c',
        region: 'recorrer',
        resalta: '5',
      }),
    ).rejects.toThrow(/lista\.c.*solo tiene 4/u);
    await expect(
      prepararCodigo(evidencia, {
        ejemplo: 'muestras/lista',
        archivo: 'lista.c',
        region: 'recorrer',
        llamadas: ['free'],
      }),
    ).rejects.toThrow(/lista\.c.*«free»/u);
  });

  it('comparar y resaltar a la vez no se puede: el cambio ya se ve', async () => {
    await expect(
      prepararCodigo(evidencia, {
        ejemplo: 'muestras/dos-versiones',
        archivo: 'recuerda.c',
        compara: 'olvida.c',
        resalta: '2',
      }),
    ).rejects.toThrow(/compara.*resalta/u);
    await expect(
      prepararCodigo(evidencia, {
        ejemplo: 'muestras/dos-versiones',
        archivo: 'recuerda.c',
        compara: 'recuerda.c',
      }),
    ).rejects.toThrow(/consigo mismo/u);
  });
});
