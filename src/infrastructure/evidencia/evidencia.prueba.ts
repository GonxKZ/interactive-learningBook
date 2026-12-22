import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type {
  EstadoDeLaMaquina,
  ManifiestoDeEjemplo,
  ResultadoDeEjemplo,
} from '#dominio/evidencia/evidencia.ts';
import { buscarEjemplos, leerEjemplo, medidasEnAhorro } from './carpetas.ts';
import { abrirEvidencia, EvidenciaInservible } from './evidencia.ts';

const manifiesto: ManifiestoDeEjemplo = {
  id: 'prueba/hola',
  titulo: 'Hola',
  archivos: ['hola.c'],
  pasos: [
    {
      id: 'gcc',
      titulo: 'Compilar y ejecutar',
      orden: 'gcc hola.c -o hola && ./hola',
      espera: { clase: 'exito', salida: { contiene: 'hola' } },
    },
  ],
  determinista: true,
};

let raiz = '';
const escribir = async (ruta: string, contenido: string): Promise<void> => {
  await mkdir(dirname(join(raiz, ruta)), { recursive: true });
  await writeFile(join(raiz, ruta), contenido);
};
const escribirJson = (ruta: string, valor: unknown): Promise<void> =>
  escribir(ruta, `${JSON.stringify(valor, null, 2)}\n`);

/** Lo que dejaría «pnpm ejemplos» después de ejecutar el ejemplo tal como está ahora en disco. */
async function sellar(estado?: EstadoDeLaMaquina): Promise<void> {
  const lectura = await leerEjemplo(raiz, 'prueba/hola', []);
  if (!lectura.bien || lectura.carpeta.huella === null) throw new Error('el ejemplo de prueba está mal');
  const resultado: ResultadoDeEjemplo = {
    id: 'prueba/hola',
    huella: lectura.carpeta.huella.valor,
    huellas: lectura.carpeta.huella.fuentes,
    ejecutado: '2026-12-16T03:00:00.000Z',
    herramientas: { gcc: '15.2.0' },
    ...(estado === undefined ? {} : { estado }),
    pasos: [
      {
        id: 'gcc',
        orden: 'gcc hola.c -o hola && ./hola',
        codigoDeSalida: 0,
        senal: null,
        salida: 'hola\n',
        errores: '',
      },
    ],
  };
  await escribirJson('ejemplos/prueba/hola/resultados.json', resultado);
}

const evidencia = () => abrirEvidencia({ raiz, nombresDeLaMaquina: ['ana'] });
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
  raiz = await mkdtemp(join(tmpdir(), 'estratos-evidencia-'));
  await escribirJson('ejemplos/prueba/hola/manifiesto.json', manifiesto);
  await escribir(
    'ejemplos/prueba/hola/hola.c',
    '#include <stdio.h>\nint main(void) { puts("hola"); return 0; }\n',
  );
  await sellar();
});

afterEach(async () => {
  await rm(raiz, { recursive: true, force: true });
});

describe('abrir la evidencia de un ejemplo', () => {
  it('devuelve el manifiesto, el resultado y el texto de cada archivo', async () => {
    const ejemplo = await evidencia().ejemplo('prueba/hola');
    expect(ejemplo.manifiesto.titulo).toBe('Hola');
    expect(ejemplo.resultado.pasos[0]?.salida).toBe('hola\n');
    expect(ejemplo.fuentes.get('hola.c')).toContain('puts("hola")');
  });

  it('cambiar una coma del código deja el resultado sin valor y dice qué archivo cambió', async () => {
    await escribir(
      'ejemplos/prueba/hola/hola.c',
      '#include <stdio.h>\nint main(void) { puts("hola,"); return 0; }\n',
    );
    expect(await fallo(evidencia().ejemplo('prueba/hola'))).toBe(
      [
        'El ejemplo «prueba/hola» no se puede mostrar:',
        '  - resultados.json es de una versión anterior del ejemplo (ha cambiado hola.c): vuelve a generarlo con «pnpm ejemplos prueba/hola»',
      ].join('\n'),
    );
  });

  it('cambiar el título no obliga a ejecutar otra vez, y se ve el título nuevo', async () => {
    await escribirJson('ejemplos/prueba/hola/manifiesto.json', { ...manifiesto, titulo: 'Hola, mundo' });
    expect((await evidencia().ejemplo('prueba/hola')).manifiesto.titulo).toBe('Hola, mundo');
  });

  it('cambiar la orden sí', async () => {
    const [paso] = manifiesto.pasos;
    await escribirJson('ejemplos/prueba/hola/manifiesto.json', {
      ...manifiesto,
      pasos: [{ ...paso, orden: 'gcc -O2 hola.c -o hola && ./hola' }],
    });
    expect(await fallo(evidencia().ejemplo('prueba/hola'))).toContain(
      'ha cambiado el manifiesto en algo que afecta al resultado',
    );
  });

  it('cambiar lo que se espera se comprueba contra lo guardado sin ejecutar', async () => {
    const [paso] = manifiesto.pasos;
    await escribirJson('ejemplos/prueba/hola/manifiesto.json', {
      ...manifiesto,
      pasos: [{ ...paso, espera: { clase: 'muere-por', senal: 'SIGSEGV' } }],
    });
    expect(await fallo(evidencia().ejemplo('prueba/hola'))).toContain(
      'el paso «gcc» espera que lo mate la señal SIGSEGV, pero en resultados.json terminó con el código 0 y escribió «hola»',
    );
  });

  it('un ejemplo que no existe, un manifiesto roto o un resultado que falta', async () => {
    expect(await fallo(evidencia().ejemplo('prueba/adios'))).toContain(
      'no hay ningún ejemplo «prueba/adios»',
    );
    await escribir('ejemplos/prueba/hola/manifiesto.json', '{ "id": ');
    expect(await fallo(evidencia().ejemplo('prueba/hola'))).toContain('manifiesto.json no es JSON válido');
    await escribirJson('ejemplos/prueba/hola/manifiesto.json', { ...manifiesto, determinsta: true });
    expect(await fallo(evidencia().ejemplo('prueba/hola'))).toContain('Llave desconocida: "determinsta"');
    await escribirJson('ejemplos/prueba/hola/manifiesto.json', manifiesto);
    await rm(join(raiz, 'ejemplos/prueba/hola/resultados.json'));
    expect(await fallo(evidencia().ejemplo('prueba/hola'))).toContain(
      'falta resultados.json: genéralo con «pnpm ejemplos prueba/hola»',
    );
  });

  it('un resultado que delata la máquina no se muestra', async () => {
    const ruta = join(raiz, 'ejemplos/prueba/hola/resultados.json');
    const guardado = await readFile(ruta, 'utf8');
    await writeFile(ruta, guardado.replace('"hola\\n"', '"hola, ana\\n"'));
    expect(await fallo(evidencia().ejemplo('prueba/hola'))).toContain(
      'guarda el nombre «ana», que es de esta máquina',
    );
  });

  it('lo que aún no se genera lo dice', async () => {
    expect(await fallo(evidencia().rayosX('rx-suma'))).toContain('«pnpm rayosx»');
    expect(await fallo(evidencia().medicion('prueba/hola'))).toContain('«pnpm mediciones»');
  });
});

describe('avisar de lo que se midió en ahorro de energía', () => {
  const estado = {
    perfil: 'low-power',
    megahercios: 1397,
    megaherciosPermitidos: 4001,
    turbo: true,
    carga: 2,
  };

  it('dice cuál es y cómo se repite, y el ejemplo sigue valiendo', async () => {
    await sellar(estado);
    expect(await medidasEnAhorro(raiz)).toEqual([
      'ejemplos/prueba/hola: se ejecutó en ahorro de energía («low-power», a 1397 MHz como mucho). Si enseña tiempos, repítelo con el perfil normal: «pnpm ejemplos prueba/hola --forzar»',
    ]);
    await expect(evidencia().ejemplo('prueba/hola')).resolves.toMatchObject({ resultado: { estado } });
  });

  it('sin saber la frecuencia, no la dice', async () => {
    await sellar({ ...estado, perfil: 'quiet', megahercios: null });
    expect((await medidasEnAhorro(raiz))[0]).toContain('ahorro de energía («quiet»). Si');
  });

  it('calla con otro perfil, sin perfil, sin estado y sin resultado', async () => {
    expect(await medidasEnAhorro(raiz)).toEqual([]);
    for (const perfil of ['balanced', 'performance', null]) {
      await sellar({ ...estado, perfil });
      expect(await medidasEnAhorro(raiz)).toEqual([]);
    }
    await rm(join(raiz, 'ejemplos/prueba/hola/resultados.json'));
    expect(await medidasEnAhorro(raiz)).toEqual([]);
  });
});

describe('buscar los ejemplos del repositorio', () => {
  it('separa los ejemplos de lo que sobra', async () => {
    await escribir('ejemplos/prueba/vacio/notas.txt', 'sin manifiesto');
    await escribir('ejemplos/prueba/suelto.c', 'int x;');
    await escribir('ejemplos/LEEME', '');
    expect(await buscarEjemplos(raiz)).toEqual({
      ejemplos: ['prueba/hola'],
      sueltos: ['ejemplos/LEEME', 'ejemplos/prueba/suelto.c', 'ejemplos/prueba/vacio'],
    });
  });

  it('sin carpeta de ejemplos no hay ninguno', async () => {
    await rm(join(raiz, 'ejemplos'), { recursive: true });
    expect(await buscarEjemplos(raiz)).toEqual({ ejemplos: [], sueltos: [] });
  });

  it('lee los archivos de las subcarpetas con su ruta', async () => {
    await escribir('ejemplos/prueba/hola/src/util.h', '');
    const lectura = await leerEjemplo(raiz, 'prueba/hola', []);
    expect(lectura.bien && lectura.carpeta.presentes).toEqual([
      'hola.c',
      'manifiesto.json',
      'resultados.json',
      'src/util.h',
    ]);
  });
});
