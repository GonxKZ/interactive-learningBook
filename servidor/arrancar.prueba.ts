import { afterEach, describe, expect, it } from 'vitest';
import { NORMA, ORIGEN } from '#dominio/hipergrafo/_pruebas/datos.ts';
import { bibliotecaDePrueba, contenidoDe } from '#infra/biblioteca/_pruebas/completa.ts';
import type { BibliotecaDePrueba } from '#infra/biblioteca/_pruebas/completa.ts';
import { pedir } from './_pruebas/peticion.ts';
import { arrancar, leerPuerto } from './arrancar.ts';
import type { Arranque } from './arrancar.ts';

let preparada: BibliotecaDePrueba | undefined;
let arrancado: Arranque | undefined;
let lineas: string[] = [];

afterEach(async () => {
  await arrancado?.servidor?.cerrar();
  await preparada?.borrar();
  arrancado = undefined;
  preparada = undefined;
  lineas = [];
});

async function intentar(
  argumentos: readonly string[],
  entorno: Readonly<Record<string, string>> = {},
): Promise<Arranque> {
  preparada ??= await bibliotecaDePrueba();
  arrancado = await arrancar({
    argumentos,
    entorno: { BIBLIOTECA_RAIZ: preparada.raiz, ...entorno },
    repositorio: preparada.repositorio,
    decir: (linea) => lineas.push(linea),
  });
  return arrancado;
}

const conPortada = async (): Promise<void> => {
  preparada = await bibliotecaDePrueba();
  await preparada.escribir('dist/index.html', '<title>Portada</title>');
};

describe('el puerto', () => {
  it.each([
    [[], {}, 4322],
    [['--puerto', '5000'], { PUERTO: '6000' }, 5000],
    [['-p', '5000'], {}, 5000],
    [[], { PUERTO: '6000' }, 6000],
    [[], { PUERTO: '' }, 4322],
    [['--puerto', '0'], {}, 0],
    [['--puerto', '65536'], {}, null],
    [['--puerto', '80a'], {}, null],
    [['--puerto=-1'], {}, null],
    [[], { PUERTO: 'x' }, null],
  ])('%j %j', (argumentos, entorno, puerto) => {
    expect(leerPuerto(argumentos, entorno)).toBe(puerto);
  });
});

describe('pnpm servir', () => {
  it('con la biblioteca, sirve el libro y sus documentos', async () => {
    await conPortada();
    const { servidor } = await intentar(['--puerto', '0']);
    const puerto = servidor?.puerto ?? 0;
    expect((await pedir(puerto, '/')).cuerpo.toString()).toContain('Portada');
    expect((await pedir(puerto, `/documentos/${NORMA.local_path ?? ''}`)).cuerpo.toString()).toBe(
      contenidoDe(NORMA),
    );
    expect(lineas.join('\n')).toContain(`http://127.0.0.1:${puerto}/`);
    expect(lineas.join('\n')).toMatch(/\d documentos/u);
  });

  it('no sirve un documento de origen, aunque esté en el catálogo', async () => {
    await conPortada();
    const { servidor } = await intentar(['--puerto', '0']);
    const direccion = `/documentos/${ORIGEN.local_path ?? ''}`;
    expect((await pedir(servidor?.puerto ?? 0, direccion)).estado).toBe(404);
  });

  it('sin la biblioteca, sirve solo el libro y lo dice', async () => {
    await conPortada();
    const { servidor } = await intentar(['--puerto', '0'], { BIBLIOTECA_RAIZ: '/no/existe' });
    expect((await pedir(servidor?.puerto ?? 0, '/')).estado).toBe(200);
    expect(lineas.join('\n')).toContain('Sin la biblioteca en disco');
  });

  it('sin el libro construido, dice qué falta', async () => {
    expect((await intentar(['--puerto', '0'])).servidor).toBeNull();
    expect(lineas).toEqual(['✗ No hay nada construido en dist/. Ejecuta antes «pnpm build».']);
  });

  it('con el puerto ocupado, propone otro', async () => {
    await conPortada();
    const { servidor } = await intentar(['--puerto', '0']);
    const ocupado = servidor?.puerto ?? 0;
    try {
      lineas = [];
      expect((await intentar(['--puerto', String(ocupado)])).servidor).toBeNull();
      expect(lineas.at(-1)).toBe(
        `✗ El puerto ${ocupado} ya está en uso. Prueba con otro: pnpm servir --puerto ${ocupado + 1}`,
      );
    } finally {
      await servidor?.cerrar();
    }
  });

  it('con un puerto imposible, lo dice', async () => {
    expect((await intentar(['--puerto', 'x'])).servidor).toBeNull();
    expect(lineas).toEqual(['✗ El puerto tiene que ser un número entre 0 y 65535.']);
  });

  it('con una opción desconocida, enseña las que hay', async () => {
    expect((await intentar(['--host', '0.0.0.0'])).servidor).toBeNull();
    expect(lineas.join('\n')).toContain('pnpm servir [--puerto 4322]');
  });

  it('con un documento cambiado, no arranca', async () => {
    preparada = await bibliotecaDePrueba();
    await preparada.escribir('dist/index.html', '');
    await preparada.escribir(`biblioteca/${NORMA.local_path ?? ''}`, 'otra cosa');
    expect((await intentar(['--puerto', '0'])).servidor).toBeNull();
    expect(lineas.join('\n')).toContain('La biblioteca no se puede abrir');
  });
});
