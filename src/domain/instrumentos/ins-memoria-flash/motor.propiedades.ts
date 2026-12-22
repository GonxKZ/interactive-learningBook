import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { leerPagina } from './controlador.ts';
import type { Accion, Configuracion, Pedido } from './controlador.ts';
import { instrumento } from './instrumento.ts';

const { motor } = instrumento;

const disco: fc.Arbitrary<Configuracion> = fc
  .record({
    politica: fc.constantFrom('en-su-sitio' as const, 'por-registro' as const),
    bloques: fc.integer({ min: 3, max: 6 }),
    paginasPorBloque: fc.integer({ min: 2, max: 8 }),
    parte: fc.integer({ min: 1, max: 100 }),
    llenas: fc.integer({ min: 0, max: 60 }),
  })
  .map(({ politica, bloques, paginasPorBloque, parte, llenas }) => {
    const mayor = (bloques - 1) * paginasPorBloque - 1;
    return {
      politica,
      bloques,
      paginasPorBloque,
      llenas,
      pedidos: [],
      logicas: Math.max(1, Math.ceil((mayor * parte) / 100)),
    };
  });

const pedido: fc.Arbitrary<Pedido> = fc.record({
  tipo: fc.constantFrom('escribir' as const, 'escribir' as const, 'olvidar' as const),
  pagina: fc.integer({ min: -1, max: 40 }),
});
const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 3, arbitrary: fc.constant({ tipo: 'avanzar' as const }) },
  { weight: 2, arbitrary: pedido.map((uno) => ({ tipo: 'pedir' as const, pedido: uno })) },
);

probarAccionesDelLector(instrumento, accion);

test.prop([disco, fc.array(accion, { maxLength: 80 })])(
  'un SSD devuelve lo último que se escribió, sea cual sea la historia',
  (configuracion, acciones) => {
    let estado = motor.iniciar(configuracion);
    for (const una of acciones) {
      const paso = motor.reducir(estado, una);
      ({ estado } = paso);
      expect(paso.sucesos.length).toBeGreaterThan(0);
      for (const suceso of paso.sucesos) expect(motor.narrar(suceso).texto).toMatch(/^[A-ZÁÉÍÓÚ].*\.$/u);
      for (const { nombre, seCumple } of motor.invariantes) expect(seCumple(estado), nombre).toBe(true);
    }
  },
);

test.prop([disco, fc.array(fc.nat({ max: 39 }), { maxLength: 80 })])(
  'nunca se programa una página que no esté borrada, y siempre queda un bloque entero libre',
  (configuracion, paginas) => {
    const pedidos = paginas.map((n) => ({ tipo: 'escribir' as const, pagina: n % configuracion.logicas }));
    let estado = motor.iniciar({ ...configuracion, pedidos });
    for (
      let accionSiguiente = motor.siguiente(estado);
      accionSiguiente !== null;
      accionSiguiente = motor.siguiente(estado)
    ) {
      const antes = estado;
      const { estado: despues, sucesos } = motor.reducir(estado, accionSiguiente);
      for (const suceso of sucesos) {
        if (suceso.tipo === 'programa') expect(antes.celdas[suceso.fisica]?.clase).toBe('borrada');
      }
      estado = despues;
    }
    for (const [i, { pagina }] of pedidos.entries()) {
      if (pedidos.slice(i + 1).some((otro) => otro.pagina === pagina)) continue;
      const llena = pagina < Math.min(configuracion.llenas, configuracion.logicas) ? 1 : 0;
      const veces = pedidos.filter((otro) => otro.pagina === pagina).length;
      expect(leerPagina(estado, pagina)?.slice(1)).toBe(String(llena + veces));
    }
    if (configuracion.politica === 'por-registro') {
      const libres = estado.borrados.filter((_, bloque) =>
        estado.celdas
          .slice(bloque * configuracion.paginasPorBloque, (bloque + 1) * configuracion.paginasPorBloque)
          .every(({ clase }) => clase === 'borrada'),
      );
      expect(libres.length).toBeGreaterThanOrEqual(1);
    }
  },
);
