/**
 * Graba en Vulkan mil fotogramas al azar y le pregunta al validador de Khronos qué pases se estorban y si las
 * barreras del motor bastan. Guarda lo que contesta en `resultados.json`.
 *
 * El validador no está en este repositorio. En Ubuntu está en el paquete `vulkan-validationlayers`, y las
 * cabeceras, en `libvulkan-dev`. No hace falta instalarlos: se descargan con `apt-get download` y se abren los dos
 * en la misma carpeta con `dpkg-deb -x`. Tampoco hace falta tarjeta, porque se usa el Vulkan por software de Mesa.
 *
 * Uso: node pruebas/lab10/fotograma/generar.ts CARPETA_DE_LOS_PAQUETES [fotogramas]
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { conBarrera, enOrden, escribirPlan, sortearPlanes } from './casos.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));
const manifiesto = z.object({ layer: z.object({ api_version: z.string() }) });

const huella = (de: string | Buffer): string => createHash('sha256').update(de).digest('hex');

function decir(linea: string): void {
  process.stdout.write(`${linea}\n`);
}

function principal(): void {
  const [, , paquetes = '', cuantos = '1000'] = process.argv;
  const planes = sortearPlanes(Number(cuantos));
  const entrada = planes.map(escribirPlan).join('');
  const capas = join(paquetes, 'usr/share/vulkan/explicit_layer.d');
  const bibliotecas = join(paquetes, 'usr/lib/x86_64-linux-gnu');
  const temporal = mkdtempSync(join(tmpdir(), 'fotograma-'));
  try {
    const programa = join(temporal, 'con-vulkan');
    execFileSync('g++', [
      ...['-std=c++23', '-O1', '-Wall', '-Wextra', '-isystem', join(paquetes, 'usr/include')],
      ...[join(CARPETA, 'con-vulkan.cpp'), '-o', programa, '-l:libvulkan.so.1'],
    ]);
    const salida = execFileSync(programa, {
      input: entrada,
      encoding: 'utf8',
      maxBuffer: 2 ** 28,
      env: {
        VK_DRIVER_FILES: '/usr/share/vulkan/icd.d/lvp_icd.json',
        VK_LAYER_PATH: capas,
        LD_LIBRARY_PATH: bibliotecas,
      },
    });
    const lineas = salida.split('\n');
    const seEstorban = planes.map((_, cual) => lineas[2 * cual] ?? '');
    let distintos = 0;
    planes.forEach((plan, cual) => {
      const suyas = (seEstorban[cual] ?? '').split(' ').filter((una) => una !== '');
      const ordenadas = enOrden(plan);
      const faltan = suyas.filter((una) => !ordenadas.has(una));
      const sobran = [...conBarrera(plan)].filter((una) => !suyas.includes(una));
      const avisos = lineas[2 * cual + 1];
      if (faltan.length === 0 && sobran.length === 0 && avisos === '0') return;
      distintos += 1;
      if (distintos > 3) return;
      decir(
        `fotograma ${cual}: faltan [${faltan.join(' ')}], sobran [${sobran.join(' ')}], avisos ${avisos ?? '?'}`,
      );
    });
    const parejas = seEstorban.reduce(
      (suma, una) => suma + una.split(' ').filter((dos) => dos !== '').length,
      0,
    );
    const barreras = planes.reduce((suma, plan) => suma + plan.barreras.length, 0);
    decir(
      `${planes.length} fotogramas, ${parejas} parejas que se estorban, ${barreras} barreras, ${distintos} distintos`,
    );
    if (distintos > 0) {
      process.exitCode = 1;
      return;
    }
    const capa = readFileSync(join(capas, 'VkLayer_khronos_validation.json'), 'utf8');
    const resultados = {
      validador: {
        version: manifiesto.parse(JSON.parse(capa)).layer.api_version,
        sha256: huella(readFileSync(join(bibliotecas, 'libVkLayer_khronos_validation.so'))),
      },
      fotogramas: huella(entrada),
      seEstorban,
    };
    const destino = join(CARPETA, 'resultados.json');
    writeFileSync(destino, `${JSON.stringify(resultados)}\n`);
    execFileSync('pnpm', ['exec', 'prettier', '--write', destino], { stdio: 'inherit' });
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal();
