/** Los textos de la historia escritos para el lector, con el grafo de verdad: no falta ni sobra ninguno. */
import { describe, expect, it } from 'vitest';
import { historiaPublica } from '#aplicacion/historia/publica.ts';
import { unionesDe } from '#aplicacion/historia/uniones.ts';
import comparaciones from '#datos/textos/comparaciones.json' with { type: 'json' };
import recorridos from '#datos/textos/recorridos.json' with { type: 'json' };
import respuestas from '#datos/textos/respuestas.json' with { type: 'json' };
import titulos from '#datos/textos/titulos.json' with { type: 'json' };
import { indexarHistoria } from '#dominio/hipergrafo/consultas.ts';
import { abrirBiblioteca } from '#infra/biblioteca/biblioteca.ts';

const biblioteca = await abrirBiblioteca();
const publica = historiaPublica(biblioteca, { ...titulos, ...respuestas, ...comparaciones, ...recorridos });
const historia = indexarHistoria(publica);

describe('los textos de la historia', () => {
  it('cada uno es de algo que está en el grafo', () => {
    const hay = new Set<string>(
      [...publica.hitos, ...publica.aristas, ...publica.hiperaristas, ...publica.rutas].map(({ id }) => id),
    );
    const escritos = [titulos, respuestas, comparaciones, recorridos].flatMap((uno) => Object.keys(uno));
    expect(escritos.filter((id) => !hay.has(id))).toEqual([]);
    expect(new Set(escritos).size).toBe(escritos.length);
  });

  it('ninguno tapa una razón del grafo que lleva su obra delante', () => {
    const conRazon = [...Object.keys(respuestas), ...Object.keys(comparaciones)].filter((id) =>
      biblioteca.correcciones.get(id)?.some(({ campo }) => campo === 'porQue'),
    );
    expect(conRazon).toEqual([]);
  });

  it('en la página de un hito no queda ningún apunte', () => {
    for (const { id, titulo } of historia.hitos) {
      expect(titulo, id).not.toMatch(/->|→|\bvs\b/u);
      for (const { porQue, arista } of unionesDe(historia, id).flatMap(({ uniones }) => uniones)) {
        expect(porQue, arista).toMatch(/^\p{Lu}.*\.$/su);
        expect(porQue, arista).not.toMatch(/->|→|—|!=|\bvs\b/u);
      }
    }
    for (const texto of [
      ...publica.hiperaristas.map(({ tema }) => tema),
      ...publica.rutas.map((r) => r.descripcion),
    ]) {
      expect(texto).toMatch(/^\p{Lu}.*\.$/su);
      expect(texto).not.toMatch(/->|usuario|atlas/iu);
    }
  });

  it('el momento en que se encargó el libro no se publica', () => {
    const fuera = biblioteca.hipergrafo.hitos.filter(({ id }) => historia.hito(id) === null);
    expect(fuera.map(({ id }) => id)).toEqual(['ms-2026-atlas-origin-synthesis']);
  });
});
