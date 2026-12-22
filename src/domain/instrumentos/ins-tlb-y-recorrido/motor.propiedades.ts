import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaTlb } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';
import { cuantosAccesos, leerAcceso, seguidosEnLaPagina } from './recorrido.ts';
import type { Recorrido } from './recorrido.ts';

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.constantFrom<Accion>({ tipo: 'leer' }, { tipo: 'seguir' }, { tipo: 'vaciar' }),
  fc.record({ tipo: fc.constant('invalidar' as const), pagina: fc.integer({ min: -1, max: 20 }) }),
);

probarAccionesDelLector(mesaDeLaTlb, acciones);

const recorridos: fc.Arbitrary<Recorrido> = fc.oneof(
  fc.record({
    forma: fc.constant('array' as const),
    enteros: fc.integer({ min: 1, max: 6000 }),
    paso: fc.integer({ min: 100, max: 2000 }),
    vueltas: fc.integer({ min: 1, max: 4 }),
  }),
  fc.record({
    forma: fc.constant('matriz' as const),
    filas: fc.integer({ min: 1, max: 12 }),
    ancho: fc.integer({ min: 8, max: 2000 }),
    columnas: fc.integer({ min: 1, max: 8 }),
    orden: fc.constantFrom('por-filas' as const, 'por-columnas' as const),
  }),
);

const configuraciones: fc.Arbitrary<Configuracion> = fc.record({
  entradas: fc.integer({ min: 1, max: 12 }),
  reemplazo: fc.constantFrom('la-mas-antigua' as const, 'al-azar' as const),
  semilla: fc.nat(1000),
  recorrido: recorridos,
});

function hastaElFinal(configuracion: Configuracion, como: 'solo' | 'de-una-en-una'): Estado {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    estado = motor.reducir(estado, como === 'solo' ? accion : { tipo: 'leer' }).estado;
  return estado;
}

/** La misma cuenta hecha de la manera más tonta posible: una lista con la usada más recientemente al final. */
function fallosConUnaLista({ entradas, recorrido }: Configuracion): number {
  let lista: readonly number[] = [];
  let fallos = 0;
  for (let numero = 0; numero < cuantosAccesos(recorrido); numero += 1) {
    const { pagina } = leerAcceso(recorrido, numero);
    if (!lista.includes(pagina)) fallos += 1;
    lista = [...lista.filter((otra) => otra !== pagina), pagina].slice(-entradas);
  }
  return fallos;
}

describe('leyes de la TLB', () => {
  test.prop([configuraciones])(
    'leer de página en página deja lo mismo que leer de uno en uno',
    (configuracion) => {
      expect(hastaElFinal(configuracion, 'solo')).toEqual(hastaElFinal(configuracion, 'de-una-en-una'));
    },
  );

  test.prop([configuraciones])(
    'echando la más antigua falla lo mismo que una lista ordenada por uso',
    (con) => {
      const configuracion = { ...con, reemplazo: 'la-mas-antigua' as const };
      expect(hastaElFinal(configuracion, 'solo').fallos).toBe(fallosConUnaLista(configuracion));
    },
  );

  test.prop([configuraciones])('si caben todas las páginas, falla una vez en cada una', (con) => {
    const paginas = new Set(
      Array.from({ length: cuantosAccesos(con.recorrido) }, (_, n) => leerAcceso(con.recorrido, n).pagina),
    ).size;
    const { fallos } = hastaElFinal({ ...con, entradas: paginas }, 'solo');
    expect(fallos).toBe(paginas);
    expect(hastaElFinal(con, 'solo').fallos).toBeGreaterThanOrEqual(paginas);
  });

  test.prop([configuraciones])('con un hueco más nunca falla más, si se echa la más antigua', (con) => {
    const antigua = { ...con, reemplazo: 'la-mas-antigua' as const };
    const conUnoMas = { ...antigua, entradas: con.entradas + 1 };
    expect(hastaElFinal(conUnoMas, 'solo').fallos).toBeLessThanOrEqual(hastaElFinal(antigua, 'solo').fallos);
  });
});

describe('leyes de los recorridos', () => {
  test.prop([recorridos])('las tandas de una misma página suman todas las lecturas', (recorrido) => {
    const total = cuantosAccesos(recorrido);
    let numero = 0;
    while (numero < total) {
      const seguidos = seguidosEnLaPagina(recorrido, numero);
      const { pagina } = leerAcceso(recorrido, numero);
      expect(leerAcceso(recorrido, numero + seguidos - 1).pagina).toBe(pagina);
      if (numero + seguidos < total) expect(leerAcceso(recorrido, numero + seguidos).pagina).not.toBe(pagina);
      numero += seguidos;
    }
    expect(numero).toBe(total);
  });

  test.prop([
    fc.integer({ min: 1, max: 12 }),
    fc.integer({ min: 8, max: 2000 }),
    fc.integer({ min: 1, max: 8 }),
  ])('por filas y por columnas se leen los mismos enteros', (filas, ancho, columnas) => {
    const leidos = (orden: 'por-filas' | 'por-columnas') => {
      const recorrido: Recorrido = { forma: 'matriz', filas, ancho, columnas, orden };
      return Array.from(
        { length: cuantosAccesos(recorrido) },
        (_, n) => leerAcceso(recorrido, n).nombre,
      ).sort();
    };
    expect(leidos('por-filas')).toEqual(leidos('por-columnas'));
  });
});
