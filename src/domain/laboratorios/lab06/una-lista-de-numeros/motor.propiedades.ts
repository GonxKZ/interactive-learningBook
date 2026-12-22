/** Lo que cumple la mesa haga lo que haga el lector, además del contrato que comprueba el arnés. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { ESCALARES_DE_RUST } from '../comun/opcion.ts';
import type { TipoDeValor } from '../comun/opcion.ts';
import { contarLineas, leerNumero } from './leer.ts';
import { bytesPedidos, cabe, disponerLista } from './memoria.ts';
import { mesa } from './mesa.ts';
import { motor } from './motor.ts';
import type { Accion } from './sucesos.ts';
import type { Configuracion, Lista, Numero } from './tipos.ts';

const numeros: fc.Arbitrary<Numero> = fc.oneof(
  fc.constant(null),
  fc.integer({ min: -130, max: 130 }),
  fc.integer(),
  fc.constantFrom(0.5, 0xd800, 2 ** 40),
);
const puestos = fc.integer({ min: -1, max: 8 });

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant({ tipo: 'paso' } as const),
  fc.constant({ tipo: 'uno' } as const),
  fc.record({ tipo: fc.constant('cambiar' as const), puesto: puestos, numero: numeros }),
  fc.record({ tipo: fc.constant('comparar' as const), uno: puestos, otro: puestos }),
);

// Cada historia examina hasta mil números en cuatro listas: con cien no cabe en el plazo.
probarAccionesDelLector(mesa, acciones, { historias: 40 });

const tipos: fc.Arbitrary<TipoDeValor> = fc
  .tuple(fc.constantFrom(...ESCALARES_DE_RUST), fc.nat({ max: 3 }))
  .map(([escalar, cuantas]) => {
    let tipo: TipoDeValor = escalar;
    for (let capa = 0; capa < cuantas; capa += 1) tipo = { opcion: tipo };
    return tipo;
  });

const listas: fc.Arbitrary<Lista> = fc.oneof(
  fc.constantFrom<Lista>(
    { lenguaje: 'c' },
    { lenguaje: 'cpp' },
    { lenguaje: 'java', guarda: 'cajas' },
    { lenguaje: 'java', guarda: 'valores' },
  ),
  tipos.map((tipo): Lista => ({ lenguaje: 'rust', tipo })),
);

const configuraciones: fc.Arbitrary<Configuracion> = fc
  .tuple(listas, fc.array(numeros, { minLength: 1, maxLength: 40 }), fc.boolean())
  .map(([lista, pedidos, enOrden]) => ({
    listas: [lista],
    numeros: pedidos,
    porPaso: 7,
    creados: enOrden ? 'en-orden' : 'desordenados',
    parejas: [],
  }));

describe('una lista cualquiera', () => {
  test.prop([configuraciones])('devuelve los mismos números que se guardaron', (pedida) => {
    const { configuracion, franjas } = motor.iniciar(pedida);
    for (const franja of franjas) {
      const leidos = configuracion.numeros.map((_, puesto) =>
        leerNumero(franja, configuracion.numeros, puesto),
      );
      expect(leidos).toEqual(configuracion.numeros);
    }
  });

  test.prop([configuraciones])('no pone dos números en el mismo sitio', (pedida) => {
    const { configuracion, franjas } = motor.iniciar(pedida);
    for (const { memoria } of franjas) {
      const { arreglo, sitios, suelto } = memoria;
      const cuantos = configuracion.numeros.length;
      const trozos = [
        { desde: arreglo.direccion, bytes: arreglo.bytesPorElemento * cuantos },
        ...[...new Set(sitios)].flatMap((sitio) =>
          sitio === null ? [] : [{ desde: sitio, bytes: suelto?.bytes ?? 0 }],
        ),
      ].toSorted((uno, otro) => uno.desde - otro.desde);
      trozos.slice(1).forEach(({ desde }, posicion) => {
        const anterior = trozos[posicion];
        expect(desde).toBeGreaterThanOrEqual((anterior?.desde ?? 0) + (anterior?.bytes ?? 0));
      });
    }
  });

  test.prop([configuraciones])(
    'pide la misma memoria se creen los números en el orden que se creen',
    (pedida) => {
      const [lista] = pedida.listas;
      const pedir = (creados: Configuracion['creados']): number =>
        bytesPedidos(disponerLista(lista, { ...pedida, creados }));
      expect(pedir('desordenados')).toBe(pedir('en-orden'));
    },
  );

  test.prop([configuraciones, fc.nat({ max: 40 })])('no trae menos líneas por leer más', (pedida, leidos) => {
    for (const { memoria } of motor.iniciar(pedida).franjas) {
      const [antes, despues] = [contarLineas(memoria, leidos), contarLineas(memoria, leidos + 1)];
      expect(despues.lineas).toBeGreaterThanOrEqual(antes.lineas);
      expect(despues.saltos).toBeGreaterThanOrEqual(antes.saltos);
      expect(antes.lineas).toBeLessThanOrEqual(antes.delArreglo + antes.deLosSueltos);
    }
  });

  test.prop([listas, numeros])('solo guarda lo que admite su tipo', (lista, numero) => {
    const { configuracion } = motor.iniciar({
      listas: [lista],
      numeros: [numero],
      porPaso: 1,
      creados: 'en-orden',
      parejas: [],
    });
    expect(configuracion.numeros).toEqual([cabe(lista, numero) ? numero : 1]);
  });
});
