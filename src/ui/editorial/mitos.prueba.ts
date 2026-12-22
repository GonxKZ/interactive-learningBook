import { describe, expect, it } from 'vitest';
import { crearLibroDePrueba, libroDePrueba } from '../../../pruebas/editorial/libro.ts';
import { evidenciaDelRepositorio, mitoDePrueba } from '../../../pruebas/editorial/mito.ts';
import type { Libro } from '#aplicacion/libro/libro.ts';
import type { Mito, OpcionDeMito } from '#dominio/mitos/mito.ts';
import { abrirAlcance } from './alcance.ts';
import type { Alcance } from './alcance.ts';
import { prepararMito } from './mitos.ts';

const abrir = (libro: Libro = libroDePrueba, conEvidencia = true): Alcance =>
  abrirAlcance({}, '/libro/ambito-y-vida/', {
    libro,
    capitulo: 'ambito-y-vida',
    ...(conEvidencia && { evidencia: evidenciaDelRepositorio }),
  });
const problemas = (alcance: Alcance): readonly string[] => alcance.informe()?.split('\n').slice(2) ?? [];

/** El libro de prueba con el mito cambiado. */
function conMito(cambios: Partial<Mito>): Libro {
  const libro = crearLibroDePrueba();
  const mito = { ...mitoDePrueba, ...cambios };
  return { ...libro, contenido: { ...libro.contenido, mitos: new Map([[mito.id, mito]]) } };
}
const conOpciones = (...opciones: readonly [OpcionDeMito, OpcionDeMito]): Libro =>
  conMito({ reto: { ...mitoDePrueba.reto, opciones } });

describe('preparar un mito', () => {
  it('la opción buena la decide lo que escribió el contraejemplo', async () => {
    const alcance = abrir();
    expect(await prepararMito(alcance, 10)).toEqual({ mito: mitoDePrueba, acierta: 1 });
    expect(alcance.informe()).toBeNull();
    // Las obras que cita se abren en el cajón sin salir de la página.
    expect(alcance.pendientes()).toEqual(['recurso:09-2026-jls27']);
  });

  it('un mito que no existe se señala, con los que hay', async () => {
    const alcance = abrir();
    expect(await prepararMito(alcance, 7)).toBeNull();
    expect(problemas(alcance)).toEqual([
      '<Mito n="7">: no hay ningún mito 7. Se esperaba el número de un mito de contenido/mitos/. Hay uno: 10.',
    ]);
  });

  it('dos veces el mismo mito en una página no se puede recordar por separado', async () => {
    const alcance = abrir();
    await prepararMito(alcance, 10);
    await prepararMito(alcance, 10);
    expect(problemas(alcance)).toEqual(['<Mito n="10">: ya está en esta página. Se esperaba una sola vez.']);
  });

  it('si ninguna opción, o más de una, describe lo que ocurrió, el reto está mal planteado', async () => {
    const [mala, buena] = mitoDePrueba.reto.opciones;
    const ninguna = abrir(conOpciones(mala, mala));
    expect(await prepararMito(ninguna, 10)).toMatchObject({ acierta: null });
    expect(problemas(ninguna)).toEqual([
      '<Mito n="10">: ninguna opción describe lo que ocurrió en el paso «ejecutar» de «_modelos/referencias-en-java». Se esperaba que lo describiera una y solo una.',
    ]);
    const dos = abrir(conOpciones(buena, buena));
    await prepararMito(dos, 10);
    expect(problemas(dos)).toEqual([
      '<Mito n="10">: 2 opciones describen lo que ocurrió en el paso «ejecutar» de «_modelos/referencias-en-java». Se esperaba que lo describiera una y solo una.',
    ]);
  });

  it('un contraejemplo o un paso que no existen se señalan', async () => {
    const sinEjemplo = abrir(conMito({ contraejemplo: { ejemplo: 'prueba/nada', paso: 'ejecutar' } }));
    expect(await prepararMito(sinEjemplo, 10)).toMatchObject({ acierta: null });
    expect(problemas(sinEjemplo)).toEqual([
      '<Mito n="10">: no hay resultados guardados de su contraejemplo, «prueba/nada». Se esperaba un ejemplo de ejemplos/ que se haya ejecutado con pnpm ejemplos.',
    ]);
    const { ejemplo } = mitoDePrueba.contraejemplo;
    const sinPaso = abrir(conMito({ contraejemplo: { ejemplo, paso: 'ejecuta' } }));
    await prepararMito(sinPaso, 10);
    expect(problemas(sinPaso)).toEqual([
      '<Mito n="10">: su contraejemplo no tiene ningún paso «ejecuta». Se esperaba uno de sus pasos. El más parecido es «ejecutar».',
    ]);
  });

  it('sin resultados en la página no se sabe cuál acierta, y no es un error', async () => {
    const alcance = abrir(libroDePrueba, false);
    expect(await prepararMito(alcance, 10)).toEqual({ mito: mitoDePrueba, acierta: null });
    expect(alcance.informe()).toBeNull();
  });
});
