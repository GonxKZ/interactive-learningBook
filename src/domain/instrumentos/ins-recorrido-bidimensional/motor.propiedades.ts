import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { paginasDe } from './estado.ts';
import { mesaDelRecorridoAnidado } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const acciones: fc.Arbitrary<Accion> = fc.constantFrom<Accion>(
  { tipo: 'leer' },
  { tipo: 'acabar-la-fila' },
  { tipo: 'otra-pagina' },
  { tipo: 'olvidar' },
);

probarAccionesDelLector(mesaDelRecorridoAnidado, acciones);

const configuraciones: fc.Arbitrary<Configuracion> = fc
  .record({
    invitado: fc.integer({ min: 1, max: 5 }),
    anfitrion: fc.integer({ min: 0, max: 5 }),
    guarda: fc.record({ fisicas: fc.boolean(), tablas: fc.boolean() }),
    separadas: fc.array(fc.integer({ min: 1, max: 5 }), { maxLength: 5 }),
  })
  .map((una) => ({ ...una, separadas: una.separadas.map((nivel) => Math.min(nivel, una.invitado)) }));

function hastaElFinal(configuracion: Configuracion, deQueManera: 'leer' | 'acabar-la-fila'): Estado {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, accion.tipo === 'leer' ? { tipo: deQueManera } : accion).estado;
  return estado;
}

/**
 * La misma cuenta escrita como la escribiría alguien que no ha visto la cuadrícula: una función que lee memoria del
 * invitado, y que para cada lectura llama a otra que lee la del hipervisor.
 */
function contarAMano(configuracion: Configuracion): readonly number[] {
  const { invitado, anfitrion, guarda } = configuracion;
  const traducidas = new Set<string>();
  const tablas = new Set<string>();
  return paginasDe(configuracion).map((pagina) => {
    let lecturas = 0;
    const llegarA = (camino: string): void => {
      if (traducidas.has(camino)) return;
      lecturas += anfitrion;
      if (guarda.fisicas) traducidas.add(camino);
    };
    let desde = 0;
    for (let nivel = 1; nivel < invitado; nivel += 1)
      if (tablas.has(pagina.slice(0, nivel).join('/'))) desde = nivel;
    for (let nivel = desde; nivel < invitado; nivel += 1) {
      llegarA(pagina.slice(0, nivel).join('/'));
      lecturas += 1;
      if (guarda.tablas && nivel + 1 < invitado) tablas.add(pagina.slice(0, nivel + 1).join('/'));
    }
    llegarA(pagina.join('/'));
    return lecturas;
  });
}

describe('leyes del recorrido anidado', () => {
  test.prop([configuraciones])('cuesta lo mismo que contándolo con dos funciones', (configuracion) => {
    expect(hastaElFinal(configuracion, 'leer').lecturas).toEqual(contarAMano(configuracion));
  });

  test.prop([configuraciones])('leer de fila en fila deja lo mismo que de una en una', (configuracion) => {
    expect(hastaElFinal(configuracion, 'acabar-la-fila')).toEqual(hastaElFinal(configuracion, 'leer'));
  });

  test.prop([configuraciones])('guardar más nunca cuesta más', (configuracion) => {
    const suma = (guarda: Configuracion['guarda']): number =>
      hastaElFinal({ ...configuracion, guarda }, 'leer').lecturas.reduce((total, una) => total + una, 0);
    const { fisicas, tablas } = configuracion.guarda;
    expect(suma({ fisicas: true, tablas })).toBeLessThanOrEqual(suma({ fisicas: false, tablas }));
    expect(suma({ fisicas, tablas: true })).toBeLessThanOrEqual(suma({ fisicas, tablas: false }));
  });

  test.prop([configuraciones])('la primera página cuesta siempre (g + 1)(h + 1) − 1', (configuracion) => {
    const { invitado, anfitrion } = configuracion;
    expect(hastaElFinal(configuracion, 'leer').lecturas[0]).toBe((invitado + 1) * (anfitrion + 1) - 1);
  });

  test.prop([configuraciones])(
    'dos páginas distintas no comparten página «física» ni marco',
    (configuracion) => {
      const { vistas } = hastaElFinal(configuracion, 'leer');
      expect(new Set(vistas).size).toBe(vistas.length);
      expect(vistas.length).toBeLessThan(256);
    },
  );
});
