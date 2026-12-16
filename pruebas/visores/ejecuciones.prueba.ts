import { describe, expect, it } from 'vitest';
import type { DatoEnMemoria, InstanteDeEjecucion } from '#dominio/evidencia/evidencia.ts';
import { evidenciaDePrueba } from './evidencia.ts';

const EJECUCIONES = [
  'ejecuciones/colgante',
  'ejecuciones/enredo',
  'ejecuciones/estaticas',
  'ejecuciones/lista',
  'ejecuciones/marcos',
  'ejecuciones/recursion',
] as const;

function contarPunteros(datos: readonly DatoEnMemoria[]): number {
  return datos.reduce(
    (suma, dato) => suma + (dato.apuntaA !== null ? 1 : 0) + contarPunteros(dato.partes),
    0,
  );
}

function punterosDe(instante: InstanteDeEjecucion): number {
  return (
    contarPunteros(instante.hilos.flatMap((hilo) => hilo.pila.flatMap((marco) => marco.datos))) +
    contarPunteros(instante.dinamica.flatMap((bloque) => bloque.contenido)) +
    contarPunteros(instante.regiones.flatMap((region) => region.datos))
  );
}

describe('las ejecuciones reales grabadas con GDB', () => {
  const evidencia = evidenciaDePrueba();

  it.each(EJECUCIONES)('%s tiene resultado, ejecución y huella vigentes', async (id) => {
    const ejemplo = await evidencia.ejemplo(id);
    const ejecucion = await evidencia.ejecucion(id);
    expect(ejecucion.id).toBe(id);
    expect(ejecucion.huella).toBe(ejemplo.resultado.huella);
    expect(ejecucion.instantes.length).toBeGreaterThan(1);
  });

  it('cubren los casos extremos del encargo: 30 marcos, 64 punteros, liberados y regiones fijas', async () => {
    const [colgante, enredo, estaticas, recursion] = await Promise.all([
      evidencia.ejecucion('ejecuciones/colgante'),
      evidencia.ejecucion('ejecuciones/enredo'),
      evidencia.ejecucion('ejecuciones/estaticas'),
      evidencia.ejecucion('ejecuciones/recursion'),
    ]);

    const maxMarcos = Math.max(
      ...recursion.instantes.map((i) => i.hilos.reduce((s, h) => s + h.pila.length, 0)),
    );
    expect(maxMarcos).toBeGreaterThanOrEqual(30);

    const maxPunteros = Math.max(...enredo.instantes.map(punterosDe));
    expect(maxPunteros).toBeGreaterThanOrEqual(64);

    const tieneLiberado = colgante.instantes.some((i) =>
      i.dinamica.some((bloque) => bloque.estado === 'liberado'),
    );
    expect(tieneLiberado).toBe(true);

    const maxRegiones = Math.max(...estaticas.instantes.map((i) => i.regiones.length));
    expect(maxRegiones).toBeGreaterThanOrEqual(3);
  });
});
