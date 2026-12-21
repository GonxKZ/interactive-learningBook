/**
 * La auditoría visual, contra páginas hechas a propósito.
 *
 * Cada página de `auditoria/paginas/rotas/` anuncia en `<meta name="auditoria-espera">` los defectos
 * que tiene, y la auditoría tiene que dar esos y ninguno más. Las de `correctas/` se parecen a un
 * defecto sin serlo (texto para lectores de pantalla, código que se desplaza, rótulos con halo sobre una
 * línea, botones de icono con la zona táctil ampliada…) y no pueden dar ningún aviso en ninguna
 * condición: una auditoría que avisa en falso se deja de mirar.
 */
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Browser } from '@playwright/test';
import { ARGUMENTOS_DE_CHROME, auditarCondicion } from '../../herramientas/auditoria/navegador/auditar.ts';
import { servirCarpeta } from '../../herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '../../herramientas/auditoria/navegador/servidor.ts';
import { condiciones } from '../../herramientas/auditoria/nucleo/condiciones.ts';
import type { Condicion } from '../../herramientas/auditoria/nucleo/condiciones.ts';

const PROYECTO = fileURLToPath(new URL('../../', import.meta.url));
const PAGINAS = fileURLToPath(new URL('./auditoria/paginas/', import.meta.url));

/** Con el contraste medido en todas: en estas páginas importa más no perderse nada que ir deprisa. */
const PARA_ROTAS = condiciones({ modo: 'completo', solo: ['390-claro', '1280-oscuro'] });
/** Las correctas pasan por todo lo que puede descolocar una página: si en algo avisan, es en falso. */
const PARA_CORRECTAS = condiciones({
  modo: 'completo',
  solo: [
    '320-claro',
    '1440-oscuro',
    '320-claro-texto-200',
    '390-claro-colores-forzados',
    '1280-oscuro-sin-js',
    'impresion-claro',
  ],
});

function paginasDe(carpeta: 'rotas' | 'correctas'): readonly string[] {
  return readdirSync(join(PAGINAS, carpeta))
    .filter((archivo) => archivo.endsWith('.html'))
    .sort();
}

/** Las clases de defecto que anuncia una página rota, en orden. */
function esperadas(archivo: string): readonly string[] {
  const html = readFileSync(join(PAGINAS, 'rotas', archivo), 'utf8');
  const anuncio = /<meta name="auditoria-espera" content="([^"]*)"/u.exec(html)?.[1] ?? '';
  return anuncio
    .split(',')
    .map((clase) => clase.trim())
    .filter((clase) => clase !== '')
    .sort();
}

test.use({ launchOptions: { args: [...ARGUMENTOS_DE_CHROME] } });

let servidor: Servidor | undefined;
test.beforeAll(async () => {
  servidor = await servirCarpeta(PAGINAS);
});
test.afterAll(async () => {
  await servidor?.cerrar();
});

/** Cada defecto que da la página en cada condición, como «condición · clase · mensaje». */
async function auditar(
  navegador: Browser,
  pagina: string,
  lista: readonly Condicion[],
): Promise<readonly string[][]> {
  if (servidor === undefined) throw new Error('El servidor de las páginas de prueba no ha arrancado');
  const avisos: string[][] = [];
  for (const condicion of lista) {
    const { defectos } = await auditarCondicion(navegador, pagina, condicion, {
      origen: servidor.origen,
      excepciones: [],
      maximoDeRecortes: 0,
    });
    avisos.push(...defectos.map(({ clase, mensaje }) => [condicion.nombre, clase, mensaje]));
  }
  return avisos;
}

test.describe('páginas rotas: cada una da justo los defectos que anuncia', () => {
  for (const archivo of paginasDe('rotas')) {
    const clases = esperadas(archivo);
    test(`${archivo}: ${clases.join(', ')}`, async ({ browser }) => {
      expect(clases, 'la página tiene que anunciar qué defectos lleva').not.toEqual([]);
      const avisos = await auditar(browser, `/rotas/${archivo}`, PARA_ROTAS);
      const encontradas = [...new Set(avisos.map(([, clase]) => clase))].sort();
      expect(encontradas, avisos.map((aviso) => aviso.join(' · ')).join('\n')).toEqual(clases);
    });
  }
});

test.describe('páginas correctas que se parecen a un defecto: ningún aviso', () => {
  for (const archivo of paginasDe('correctas')) {
    test(archivo, async ({ browser }) => {
      const avisos = await auditar(browser, `/correctas/${archivo}`, PARA_CORRECTAS);
      expect(avisos.map((aviso) => aviso.join(' · '))).toEqual([]);
    });
  }
});

test.describe('la orden pnpm visual', () => {
  const visual = (...argumentos: readonly string[]) =>
    spawnSync(process.execPath, ['herramientas/auditoria/visual.ts', '--raiz', PAGINAS, ...argumentos], {
      cwd: PROYECTO,
      encoding: 'utf8',
    });

  test('con defectos termina con 1 y deja el informe con la imagen de cada uno', () => {
    const informe = test.info().outputPath('informe');
    const { status, stdout } = visual('--rapido', '--informe', informe, 'rotas/contraste');
    expect(status).toBe(1);
    expect(stdout).toContain('Contraste insuficiente');
    expect(readFileSync(join(informe, 'informe.json'), 'utf8')).toContain('"clase": "contraste"');
    expect(readFileSync(join(informe, 'index.html'), 'utf8')).toContain('<img');
    expect(readdirSync(join(informe, 'recortes')).filter((archivo) => archivo.endsWith('.png'))).not.toEqual(
      [],
    );
  });

  test('sin defectos termina con 0', () => {
    const { status, stdout } = visual(
      '--rapido',
      '--informe',
      test.info().outputPath('informe'),
      'correctas/tarjetas',
    );
    expect(status).toBe(0);
    expect(stdout).toContain('Ningún defecto en 1 página');
  });

  test('si no puede auditar, lo dice y termina con 2', () => {
    const { status, stderr } = visual('no-hay-ninguna-pagina-asi');
    expect(status).toBe(2);
    expect(stderr).toContain('Ninguna página coincide con «no-hay-ninguna-pagina-asi»');
  });
});
