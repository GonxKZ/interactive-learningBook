/** El contrato lo comprueba `pruebas/laboratorio`; aquí está lo que se lee en la mesa. */
import { describe, expect, it } from 'vitest';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import {
  guionDeEnsayos,
  guionDeMesa,
  guionDeOtrosFinales,
  guionDePiezas,
  idsQueSobran,
} from '../comun/_pruebas/guion.ts';
import { probarDeUnaVez } from '../comun/_pruebas/deUnaVez.ts';
import { ensayos } from './_pruebas/ensayos.ts';
import { mesaDeArboles } from './mesa.ts';

describe('lo que se lee en la mesa', () => {
  it('es lo que dice su guion', async () => {
    await expect(guionDeMesa(mesaDeArboles)).toMatchFileSnapshot('_pruebas/guion.txt');
  });

  it('cada pieza cuenta cómo está', async () => {
    await expect(guionDePiezas(mesaDeArboles)).toMatchFileSnapshot('_pruebas/piezas.txt');
  });

  it('las operaciones que no salen en ninguna escena también se cuentan', async () => {
    await expect(guionDeEnsayos(mesaDeArboles, ensayos)).toMatchFileSnapshot('_pruebas/ensayos.txt');
  });

  it('las respuestas cambian si las historias acaban de otra manera', async () => {
    await expect(guionDeOtrosFinales(mesaDeArboles)).toMatchFileSnapshot('_pruebas/otros-finales.txt');
  });

  it('solo existen las piezas que se enseñan', () => {
    expect(idsQueSobran(mesaDeArboles)).toEqual([]);
  });
});

probarDeUnaVez(mesaDeArboles, [
  { tipo: 'poner', clave: 0 },
  { tipo: 'quitar', clave: 24 },
  { tipo: 'poner', clave: 24 },
  { tipo: 'quitar', clave: 6 },
  { tipo: 'recorrer', clave: 0 },
]);

describe('las respuestas que dependen de las líneas de caché', () => {
  // Un programa no elige a cuántos bytes del principio de una línea empieza lo que le da `malloc`.
  it.each(['veinte-preguntas', 'lo-mismo-con-menos-saltos', 'recien-hecho-y-envejecido'])(
    'en «%s» son las mismas empiece donde empiece el montón',
    (id) => {
      const { motor, escenarios } = mesaDeArboles;
      const escena = escenarios.find((una) => una.id === id);
      expect(escena?.comparar).toBeDefined();
      if (escena?.comparar === undefined) return;
      const { configuracion, comparar } = escena;
      const opciones = [0, 16, 32, 48].map((principio) => {
        const movida = {
          ...escena,
          configuracion: { ...configuracion, principio },
          comparar: { ...comparar, configuracion: { ...comparar.configuracion, principio } },
        };
        const respuesta = responder(motor, movida, { claveDe: () => '', maximo: 10_000 });
        return respuesta?.clase === 'respondida' ? respuesta.opcion : respuesta;
      });
      expect(new Set(opciones).size).toBe(1);
      expect(opciones[0]).toEqual(expect.any(Number));
    },
  );
});

it('un árbol envejecido da los mismos saltos y toca las mismas líneas que uno recién hecho', () => {
  const { motor, escenarios } = mesaDeArboles;
  const escena = escenarios.find(({ id }) => id === 'recien-hecho-y-envejecido');
  const [nuevo, viejo] = [escena?.configuracion, escena?.comparar?.configuracion].map((configuracion) => {
    if (configuracion === undefined) return null;
    const { estado } = motor.reducir(motor.iniciar(configuracion), { tipo: 'terminar' });
    return {
      lineas: new Set(estado.medida.traza.map(({ direccion }) => Math.floor(direccion / 64))),
      cuentas: estado.terminadas[0]?.cuentas,
    };
  });
  expect(nuevo?.lineas).toEqual(viejo?.lineas);
  expect(nuevo?.cuentas?.saltos).toBe(viejo?.cuentas?.saltos);
  expect(nuevo?.cuentas?.saltos).toBe(2 * 31);
});
