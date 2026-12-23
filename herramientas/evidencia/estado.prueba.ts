import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { vigilarLaMaquina } from './estado.ts';

let raiz = '';
const escribir = async (ruta: string, texto: string): Promise<void> => {
  await mkdir(dirname(join(raiz, ruta)), { recursive: true });
  await writeFile(join(raiz, ruta), `${texto}\n`);
};
const NUCLEO = 'sys/devices/system/cpu';

beforeEach(async () => {
  raiz = await mkdtemp(join(tmpdir(), 'estratos-estado-'));
});
afterEach(() => rm(raiz, { recursive: true, force: true }));

describe('cómo está la máquina', () => {
  it('se queda con la frecuencia más alta que ha visto y con la carga de antes de empezar', async () => {
    await escribir('proc/loadavg', '1.50 2.00 3.00 1/900 4242');
    await escribir('sys/firmware/acpi/platform_profile', 'low-power');
    await escribir(`${NUCLEO}/cpufreq/boost`, '1');
    for (const nucleo of ['cpu0', 'cpu1']) {
      await escribir(`${NUCLEO}/${nucleo}/cpufreq/scaling_cur_freq`, '600000');
      await escribir(`${NUCLEO}/${nucleo}/cpufreq/scaling_max_freq`, '4001000');
    }
    const terminar = await vigilarLaMaquina(raiz);
    await escribir(`${NUCLEO}/cpu1/cpufreq/scaling_cur_freq`, '1397123');
    await escribir('proc/loadavg', '9.00 2.00 3.00 1/900 4242');
    expect(await terminar()).toEqual({
      perfil: 'low-power',
      megahercios: 1397,
      megaherciosPermitidos: 4001,
      turbo: true,
      carga: 1.5,
    });
  });

  it('lo que la máquina no cuenta queda sin saber', async () => {
    const terminar = await vigilarLaMaquina(raiz);
    expect(await terminar()).toEqual({
      perfil: null,
      megahercios: null,
      megaherciosPermitidos: null,
      turbo: null,
      carga: null,
    });
  });
});
