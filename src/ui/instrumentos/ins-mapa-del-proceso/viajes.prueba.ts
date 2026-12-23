import { describe, expect, it } from 'vitest';
import { mapaDelProceso } from '#dominio/instrumentos/ins-mapa-del-proceso/instrumento.ts';
import { viajesDe } from './viajes.ts';

const { motor, escenarios } = mapaDelProceso;

/** Lo que se mueve en cada paso de una escena, con el paso que es. */
function pasosDe(escena: string) {
  const configuracion = escenarios.find(({ id }) => id === escena)?.configuracion;
  if (configuracion === undefined) throw new Error(`no hay ninguna escena «${escena}»`);
  let anterior = motor.iniciar(configuracion);
  const pasos = new Map<string, ReturnType<typeof viajesDe>>();
  for (let accion = motor.siguiente(anterior); accion !== null; accion = motor.siguiente(anterior)) {
    const { estado, sucesos } = motor.reducir(anterior, accion);
    const [suceso] = sucesos;
    pasos.set(
      suceso?.tipo === 'paso' ? suceso.paso : String(pasos.size),
      viajesDe({ sucesos, anterior, estado }),
    );
    anterior = estado;
  }
  return pasos;
}

describe('lo que se mueve al formarse el mapa', () => {
  const pasos = pasosDe('hasta-main');

  it('cada segmento sale de su sitio en el archivo', () => {
    expect(pasos.get('segmento-1')).toEqual([
      { desde: 'archivo-programa/carga-1', hacia: 'programa-1', que: '4 KiB' },
    ]);
    expect(pasos.get('encima-1')).toEqual([
      { desde: 'archivo-biblioteca/carga-1', hacia: 'biblioteca-1', que: '1632 KiB' },
    ]);
    expect(pasos.get('interprete')?.map(({ hacia }) => hacia)).toEqual([
      'enlazador-0',
      'enlazador-1',
      'enlazador-2',
      'enlazador-3',
    ]);
  });

  it('la memoria que no sale de ningún archivo aparece sin que llegue nada', () => {
    for (const paso of ['prestado', 'pila', 'trabajo', 'encima-ceros', 'hilo', 'monton'])
      expect(pasos.get(paso), paso).toEqual([]);
  });

  it('al cerrar unas tablas, una región se parte y el trozo se queda sin permiso de escritura', () => {
    expect(pasos.get('cerrar-programa')).toEqual([
      { desde: 'programa-3', hacia: 'programa-3-cerrada', que: 'r--' },
    ]);
    expect(pasos.get('cerrar-biblioteca')).toEqual([
      { desde: 'biblioteca-3', hacia: 'biblioteca-3-cerrada', que: 'r--' },
    ]);
  });

  it('quitar una región o ponerle nombre no mueve nada', () => {
    expect(pasos.get('soltar-cache')).toEqual([]);
    for (const viajes of pasosDe('sin-nombres').values()) expect(viajes).toEqual([]);
  });
});
