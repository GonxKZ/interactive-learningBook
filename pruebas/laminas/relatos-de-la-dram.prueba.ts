import { describe, expect, it } from 'vitest';
import { CASOS } from '#contenido/laminas/lam-organizacion-de-la-dram/casos.ts';
import lamina from '#contenido/laminas/lam-organizacion-de-la-dram/lamina.ts';
import { OBRAS, RELATOS } from '#contenido/laminas/lam-organizacion-de-la-dram/relatos.ts';
import { destinosDe, partir } from '#dominio/anatomia/relato.ts';

const piezas = new Set(lamina.piezas.map(({ id }) => id));

describe('los relatos de la lámina de la DRAM', () => {
  it('todas las piezas tienen el suyo, y ninguno es de una pieza que no exista', () => {
    expect(Object.keys(RELATOS).toSorted()).toEqual([...piezas].toSorted());
  });

  it('se puede ir a todas las piezas y a todos los casos, y ningún enlace lleva a ninguna parte', () => {
    const destinos = Object.entries(RELATOS).map(([id, relato]) => ({ id, ...destinosDe(relato) }));
    for (const { id, piezas: a } of destinos) {
      expect([id, a.filter((otra) => !piezas.has(otra) || otra === id)]).toEqual([id, []]);
    }
    expect(
      [...piezas].filter((id) => id !== 'modulo' && !destinos.some(({ piezas: a }) => a.includes(id))),
    ).toEqual(['canal']);
    expect(new Set(destinos.flatMap(({ casos }) => casos))).toEqual(new Set(Object.keys(CASOS)));
  });

  it('cada cita usa una obra que la lámina ya cita', () => {
    const citadas = new Set(lamina.fuentes.map(({ recurso }) => recurso));
    const obras = Object.values(RELATOS)
      .flatMap(({ apartados }) => apartados.flatMap(({ parrafos }) => parrafos.flatMap(partir)))
      .flatMap((trozo) => (trozo.clase === 'cita' ? [OBRAS[trozo.obra]] : []));
    expect(obras.length).toBeGreaterThan(40);
    for (const obra of obras) expect(citadas).toContain(obra);
  });
});
