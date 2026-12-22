import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { DatoEnMemoria, Ejecucion, ManifiestoDeEjemplo } from '#dominio/evidencia/evidencia.ts';
import { leerEjecucion, revisarEjecuciones } from './ejecuciones.ts';
import { abrirEvidencia, EvidenciaInservible } from './evidencia.ts';

const CODIGO = 'int main(void) {\n    int x = 7;\n    return x - 7;\n}\n';
const manifiesto: ManifiestoDeEjemplo = {
  id: 'prueba/siete',
  titulo: 'Siete',
  archivos: ['siete.c'],
  pasos: [{ id: 'gcc', titulo: 'Compilar', orden: 'gcc siete.c', espera: { clase: 'exito' } }],
  determinista: true,
  ejecucion: {
    lenguaje: 'c',
    preparar: 'gcc -g -O0 siete.c -o siete',
    programa: './siete',
    comentarios: [{ en: 'return x - 7;', texto: 'Aquí `x` ya vale 7.' }],
  },
};
const { ejecucion: _, ...sinEjecucion } = manifiesto;

const x: DatoEnMemoria = {
  id: 'marco-1/x:2',
  nombre: 'x',
  tipo: 'int',
  desplazamiento: -20,
  bytes: 4,
  valor: '7',
  representacion: '07000000',
  estado: 'vivo',
  apuntaA: null,
  partes: [],
};
const grabada = (huella: string, datos: readonly DatoEnMemoria[] = [x]): Ejecucion => ({
  id: 'prueba/siete',
  huella,
  generado: '2026-12-22T00:00:00.000Z',
  herramientas: { gdb: 'GNU gdb 17.1' },
  instantes: [
    {
      hilos: [
        {
          id: 'hilo-1',
          nombre: 'principal',
          archivo: 'siete.c',
          linea: 3,
          pila: [
            {
              id: 'marco-1',
              funcion: 'main',
              linea: 3,
              archivo: 'siete.c',
              tramo: { desde: -32, hasta: 0 },
              guardados: [{ registro: 'rip', desplazamiento: -8, bytes: 8 }],
              datos,
            },
          ],
        },
      ],
      regiones: [],
      dinamica: [],
      salida: '',
      comentario: null,
    },
  ],
  desenlace: { clase: 'termina', codigo: 0 },
});

let raiz = '';
const escribir = async (ruta: string, contenido: string): Promise<void> => {
  await mkdir(dirname(join(raiz, ruta)), { recursive: true });
  await writeFile(join(raiz, ruta), contenido);
};
const escribirManifiesto = (valor: unknown): Promise<void> =>
  escribir('ejemplos/prueba/siete/manifiesto.json', JSON.stringify(valor));
const guardar = (valor: unknown): Promise<void> =>
  escribir('ejemplos/prueba/siete/ejecucion.json', JSON.stringify(valor));
const huellaDeAhora = async (): Promise<string> => {
  const lectura = await leerEjecucion(raiz, 'prueba/siete', []);
  if (!lectura.bien || lectura.carpeta.huella === null) throw new Error('el ejemplo de prueba está mal');
  return lectura.carpeta.huella.valor;
};
const abrir = () => abrirEvidencia({ raiz, nombresDeLaMaquina: ['ana'] }).ejecucion('prueba/siete');
const fallo = async (promesa: Promise<unknown>): Promise<string> => {
  try {
    await promesa;
  } catch (error) {
    if (error instanceof EvidenciaInservible) return error.message;
    throw error;
  }
  throw new Error('se esperaba que fallara');
};

beforeEach(async () => {
  raiz = await mkdtemp(join(tmpdir(), 'estratos-ejecuciones-'));
  await escribirManifiesto(manifiesto);
  await escribir('ejemplos/prueba/siete/siete.c', CODIGO);
  await guardar(grabada(await huellaDeAhora()));
});

afterEach(async () => {
  await rm(raiz, { recursive: true, force: true });
});

describe('abrir una ejecución grabada', () => {
  it('la devuelve entera, con el comentario del autor en su línea', async () => {
    const { instantes, desenlace } = await abrir();
    expect(instantes[0].comentario).toBe('Aquí `x` ya vale 7.');
    expect(instantes[0].hilos[0].pila[0]?.datos).toEqual([x]);
    expect(desenlace).toEqual({ clase: 'termina', codigo: 0 });
  });

  it('corregir un comentario no obliga a grabar otra vez', async () => {
    const ejecucion = { ...manifiesto.ejecucion, comentarios: [{ en: 'return x - 7;', texto: 'Otro.' }] };
    await escribirManifiesto({ ...manifiesto, ejecucion });
    expect((await abrir()).instantes[0].comentario).toBe('Otro.');
  });

  it('cambiar el código o la orden de compilar, sí', async () => {
    await escribir('ejemplos/prueba/siete/siete.c', CODIGO.replace('= 7', '= 8'));
    expect(await fallo(abrir())).toContain('es de una versión anterior del ejemplo');
    await escribir('ejemplos/prueba/siete/siete.c', CODIGO);
    const ejecucion = { ...manifiesto.ejecucion, preparar: 'gcc -g -O2 siete.c -o siete' };
    await escribirManifiesto({ ...manifiesto, ejecucion });
    expect(await fallo(abrir())).toContain('vuelve a generarlo con «pnpm ejecuciones prueba/siete»');
  });

  it('dice por qué no puede enseñarla', async () => {
    await rm(join(raiz, 'ejemplos/prueba/siete/ejecucion.json'));
    expect(await fallo(abrir())).toBe(
      'La ejecución de «prueba/siete» no se puede mostrar:\n  - falta ejecucion.json: genéralo con «pnpm ejecuciones prueba/siete»',
    );
    await escribirManifiesto(sinEjecucion);
    expect(await fallo(abrir())).toContain('su manifiesto no tiene la clave «ejecucion»');
    await escribirManifiesto({ id: 3 });
    expect(await fallo(abrir())).toContain('manifiesto.json');
  });

  it('una grabación que delata la máquina no se muestra', async () => {
    await guardar(grabada(await huellaDeAhora(), [{ ...x, valor: '"hola, ana"' }]));
    expect(await fallo(abrir())).toContain('guarda el nombre «ana», que es de esta máquina');
  });
});

describe('lo guardado tiene que tener la forma acordada', () => {
  it.each([
    ['sin instantes', { instantes: [] }, 'instantes'],
    ['con un campo de más', { sobra: 1 }, 'sobra'],
    ['con un desenlace que no existe', { desenlace: { clase: 'explota' } }, 'desenlace'],
  ])('%s, dice cuál es el campo', async (_caso, cambios, campo) => {
    await guardar({ ...grabada(await huellaDeAhora()), ...cambios });
    const mensaje = await fallo(abrir());
    expect(mensaje).toContain('ejecucion.json no se puede leer');
    expect(mensaje).toContain(campo);
  });

  it('también dentro de las partes de un dato', async () => {
    const roto = { ...x, partes: [{ ...x, id: 'marco-1/x:2.y', estado: 'dormido' }] };
    const buena = grabada(await huellaDeAhora());
    const [instante] = buena.instantes;
    const [hilo] = instante.hilos;
    const pila = hilo.pila.map((marco) => ({ ...marco, datos: [roto] }));
    await guardar({ ...buena, instantes: [{ ...instante, hilos: [{ ...hilo, pila }] }] });
    expect(await fallo(abrir())).toContain('partes.0.estado');
  });
});

describe('revisar todas las del repositorio', () => {
  it('sin nada que objetar, no dice nada', async () => {
    await escribir(
      'ejemplos/prueba/otro/manifiesto.json',
      JSON.stringify({ ...sinEjecucion, id: 'prueba/otro' }),
    );
    await escribir('ejemplos/prueba/otro/siete.c', CODIGO);
    expect(await revisarEjecuciones(raiz, [])).toEqual([]);
  });

  it('dice en qué carpeta está cada problema, y deja los del ejemplo a quien revisa los ejemplos', async () => {
    await guardar(grabada('otra'));
    await escribir('ejemplos/prueba/roto/manifiesto.json', '{');
    expect(await revisarEjecuciones(raiz, [])).toEqual([
      'ejemplos/prueba/siete: ejecucion.json es de una versión anterior del ejemplo (ha cambiado el manifiesto o alguno de sus archivos): vuelve a generarlo con «pnpm ejecuciones prueba/siete»',
    ]);
  });

  it('una grabación que ya nadie pide sobra', async () => {
    await escribirManifiesto(sinEjecucion);
    expect(await revisarEjecuciones(raiz, [])).toEqual([
      expect.stringContaining('el manifiesto no pide ninguna ejecución'),
    ]);
  });
});
