import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-mapa-de-lo-decidible/lamina.ts';
import {
  estadoDelPaso,
  REPOSO,
  montaje,
  PREGUNTAS,
} from '#contenido/laminas/lam-mapa-de-lo-decidible/montaje.ts';
import { cabeEnSuDibujo, correspondeALaLamina, encendidas, losTextosCaben } from './montajes.ts';

describe('el mapa de lo decidible', () => {
  it('tiene todas las piezas de la lámina, y cada pregunta en el terreno que le toca', () => {
    correspondeALaLamina(montaje(REPOSO), lamina);
    const padres = new Map(lamina.piezas.map(({ id, padre }) => [id, padre]));
    for (const { id, terreno } of PREGUNTAS) expect(padres.get(id)).toBe(terreno);
  });

  it('lo que se confirma es lo que dice el nombre de cada terreno', () => {
    for (const { terreno, seConfirma } of PREGUNTAS) {
      expect(seConfirma.includes('si'), 'confirmar los síes es ser semidecidible').toBe(terreno !== 'ni-eso');
      expect(seConfirma.length === 2, 'confirmar los dos es ser decidible').toBe(terreno === 'decidible');
    }
  });

  it('al elegir una respuesta se encienden las preguntas en las que se confirma', () => {
    expect(encendidas(montaje({ respuesta: 'si' }))).toEqual([
      'decidible/goto',
      'decidible/mil-pasos',
      'decidible/un-kib',
      'parada',
      'semidecidible/escribe',
      'semidecidible/sin-valor',
    ]);
    expect(encendidas(montaje({ respuesta: 'no' }))).toEqual([
      'decidible/goto',
      'decidible/mil-pasos',
      'decidible/un-kib',
      'ni-eso/no-se-para',
      'ni-eso/nunca-sin-valor',
    ]);
    expect(encendidas(montaje(REPOSO))).toEqual([]);
  });

  it('en los recorridos se enciende la pregunta de la que se habla, salvo en el primero', () => {
    for (const { id, pasos } of lamina.recorridos) {
      for (const [i, { pieza }] of pasos.entries()) {
        const luces = encendidas(montaje(estadoDelPaso(id, i)));
        expect(luces).toContain(pieza);
      }
    }
  });

  it('en cada paso cambia algo de lo que se dibuja, y un paso que no existe es un error', () => {
    for (const { id, pasos } of lamina.recorridos) {
      const dibujos = pasos.map((_, i) => JSON.stringify(montaje(estadoDelPaso(id, i))));
      expect(new Set(dibujos).size).toBe(pasos.length);
      expect(() => estadoDelPaso(id, pasos.length)).toThrow('no conoce el paso');
    }
    expect(() => estadoDelPaso('otro', 0)).toThrow('«otro»');
  });

  it('hay una flecha por cada pregunta que se convierte en otra, y ninguna cambia de terreno', () => {
    const cambios = lamina.relaciones.filter(({ tipo }) => tipo === 'transforma');
    const { solidos } = montaje(REPOSO);
    expect(solidos.filter(({ forma }) => forma === 'hilo')).toHaveLength(cambios.length);
    expect(solidos.filter(({ id }) => id.startsWith('punta-'))).toHaveLength(cambios.length);
    // Si se pudiera pasar de la parada a una decidible, la parada también lo sería.
    const terreno = new Map(PREGUNTAS.map((una) => [una.id, una.terreno]));
    for (const { desde, hacia } of cambios) expect(terreno.get(desde)).toBe(terreno.get(hacia));
  });

  it('cabe entero, y las letras en su papel', () => {
    cabeEnSuDibujo(montaje(REPOSO));
    losTextosCaben(montaje(REPOSO));
  });
});
