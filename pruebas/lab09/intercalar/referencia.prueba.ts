import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CARRERA } from '#dominio/laboratorios/lab09/intercalar/ejecucion.ts';
import { explorar } from '#dominio/laboratorios/lab09/intercalar/exploracion.ts';
import { programasAlAzar } from './al-azar.ts';
import { compararPrograma } from './comparar.ts';
import { PUBLICADOS } from './publicados.ts';

describe('los finales de las pruebas clásicas son los publicados', () => {
  it.each(PUBLICADOS)('$regla · $nombre ($recurso, $lugar)', ({ regla, programa, final, permitido }) => {
    expect(explorar(programa, regla)?.finales.includes(final)).toBe(permitido);
  });
});

describe('el motor y la referencia dan los mismos finales', () => {
  it('en ochenta programas al azar, con las cuatro reglas', () => {
    for (const programa of programasAlAzar(2026, 80)) {
      expect(compararPrograma(programa).diferencias, JSON.stringify(programa)).toEqual([]);
    }
  });

  it('lo que hace una máquina con el programa compilado está siempre permitido por C++', () => {
    for (const programa of programasAlAzar(39, 300)) {
      const deCpp = new Set(explorar(programa, 'cpp')?.finales);
      if (deCpp.has(CARRERA)) continue;
      for (const regla of ['sc', 'x86', 'armv8'] as const) {
        const fuera = (explorar(programa, regla)?.finales ?? []).filter((final) => !deCpp.has(final));
        expect(fuera, `${regla}: ${JSON.stringify(programa)}`).toEqual([]);
      }
    }
  });

  it('el contraste largo que hay en el repositorio no encontró ninguna diferencia', () => {
    const resumen: unknown = JSON.parse(
      readFileSync(new URL('resultados/referencia.json', import.meta.url), 'utf8'),
    );
    expect(resumen).toMatchObject({ semilla: 9, programas: 20_000, conDiferencias: 0 });
  });
});
