import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { avisosDe } from './construir.ts';
import { conTurno } from './turno.ts';

const TURNO = JSON.stringify(new URL('./turno.ts', import.meta.url).href);

let carpeta = '';
let turno = '';
beforeEach(async () => {
  carpeta = await mkdtemp(join(tmpdir(), 'turno-'));
  turno = join(carpeta, 'turno');
});
afterEach(() => rm(carpeta, { recursive: true, force: true }));

/** Otro proceso que toma el turno y ejecuta esto mientras lo tiene. */
function otroProceso(tarea: string): ChildProcess {
  const codigo = `
    import { readFile, writeFile } from 'node:fs/promises';
    import { setTimeout as pausa } from 'node:timers/promises';
    import { conTurno } from ${TURNO};
    await conTurno(${JSON.stringify(turno)}, async () => { ${tarea} });`;
  return spawn(process.execPath, ['--input-type=module', '--eval', codigo], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
}

const alAcabar = (proceso: ChildProcess) =>
  new Promise<number | null>((listo) => proceso.once('close', (codigo) => listo(codigo)));

describe('el turno entre procesos', () => {
  it('ocho procesos a la vez pasan de uno en uno', async () => {
    const cuenta = join(carpeta, 'cuenta');
    await writeFile(cuenta, '0');
    // Leer, esperar y escribir: si dos coinciden, uno pisa al otro y la cuenta se queda corta.
    const sumar = `
      const cuenta = Number(await readFile(${JSON.stringify(cuenta)}, 'utf8'));
      await pausa(20);
      await writeFile(${JSON.stringify(cuenta)}, String(cuenta + 1));`;
    const codigos = await Promise.all(Array.from({ length: 8 }, () => alAcabar(otroProceso(sumar))));
    expect(codigos).toEqual(Array.from({ length: 8 }, () => 0));
    expect(await readFile(cuenta, 'utf8')).toBe('8');
    expect(await readdir(turno)).toEqual([]);
  });

  it('si quien lo tiene muere sin soltarlo, lo hereda uno de los que esperan', async () => {
    const muerto = otroProceso(`console.log('dentro'); await pausa(600_000);`);
    await new Promise((listo) => muerto.stdout?.once('data', listo));
    const cierre = alAcabar(muerto);
    let dentro = 0;
    const esperan = Array.from({ length: 4 }, () =>
      conTurno(turno, async () => {
        dentro += 1;
        const juntos = dentro;
        await new Promise((listo) => setTimeout(listo, 20));
        dentro -= 1;
        return juntos;
      }),
    );
    muerto.kill('SIGKILL');
    await cierre;
    expect(await Promise.all(esperan)).toEqual([1, 1, 1, 1]);
  });

  it('lo suelta aunque la tarea falle, y el fallo llega a quien la pidió', async () => {
    const falla = conTurno(turno, () => Promise.reject(new Error('no compila')));
    await expect(falla).rejects.toThrow('no compila');
    expect(await conTurno(turno, () => Promise.resolve('libre'))).toBe('libre');
  });

  it('si no queda libre a tiempo, dice qué proceso lo tiene y no se lo quita', async () => {
    await conTurno(turno, async () => {
      const [mio] = await readdir(turno);
      await expect(conTurno(turno, () => Promise.resolve(), 0)).rejects.toThrow(
        `lo tiene el proceso ${String(process.pid)}.`,
      );
      expect(await readdir(turno)).toEqual([mio]);
    });
    expect(await readdir(carpeta)).toEqual(['turno']);
  });
});

describe('los avisos de una construcción', () => {
  const PAGINAS = '04:50:01   ├─ /glosario/tlb/index.html (+1ms) \n';

  it('deja cada error con su detalle, aunque empiece a mitad de línea, y quita las páginas', () => {
    const registro = `${PAGINAS}04:50:01   ├─ /libro/hilos/index.html04:50:01 [ERROR] No se dibuja hilos.\n    at render (a.mjs:1)\n${PAGINAS}04:50:02 [WARN] [build] Tarda.\n`;
    expect(avisosDe(registro, '', false)).toBe(
      '04:50:01 [ERROR] No se dibuja hilos.\n    at render (a.mjs:1)\n04:50:02 [WARN] [build] Tarda.',
    );
  });

  it('si se cae sin decir nada a la manera de Astro, deja lo último que escribió como error', () => {
    const errores = `${'línea\n'.repeat(100)}TypeError: x no es una función\n    at y.js:3\n`;
    const avisos = avisosDe(`${PAGINAS}${errores}`, errores, false).split('\n');
    expect(avisos).toHaveLength(40);
    expect(avisos.slice(-2)).toEqual(['TypeError: x no es una función', '    at y.js:3']);
  });

  it('una construcción limpia no deja nada', () => {
    expect(avisosDe(PAGINAS.repeat(3), '(node:1) Warning: algo de Node\n', true)).toBe('');
  });
});
