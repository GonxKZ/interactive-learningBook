/** Las reglas de cada tabla, con tablas rotas a propósito: cada una tiene que notar lo suyo. */
import { describe, expect, it } from 'vitest';
import { escribirMemoria, leerMemoria } from '../comun/grabadora.ts';
import { rango } from '../comun/numeros.ts';
import { mesaDeTablas } from './mesa.ts';
import { VACIA, claveEn, clavesDe, direccionDeCasilla, etiquetaDe } from './modelo.ts';
import type { EstadoDeTabla, Estrategia } from './modelo.ts';
import type { Estado } from './tipos.ts';

const { motor, escenarios } = mesaDeTablas;
const [{ configuracion }] = escenarios;
const DIEZ = rango(1, 11);
const CUENTA = 'la tabla cuenta bien sus claves';
const ETIQUETA = 'cada byte de control lleva la etiqueta de su clave';
const SITIO = 'siempre queda una casilla vacía donde parar';
const ROBIN = 'en Robin Hood nadie está más lejos de su sitio que quien podría cederle el suyo';

const tablaCon = (estrategia: Estrategia): Estado =>
  motor.iniciar({ ...configuracion, estrategia, capacidad: 16, carga: 75, inicial: DIEZ, programa: [] });

/** La misma tabla con otros números en algunas direcciones o con otra cuenta. */
const con = (
  estado: Estado,
  { cambios = {}, n }: { cambios?: Readonly<Record<number, number>>; n?: number },
): Estado => {
  const { datos } = estado;
  const rotos: EstadoDeTabla = {
    ...datos,
    memoria: escribirMemoria({ ...leerMemoria(datos.memoria), ...cambios }),
    cabecera: { ...datos.cabecera, n: n ?? datos.cabecera.n },
  };
  return { ...estado, datos: rotos };
};

const rotas = (estado: Estado): readonly string[] =>
  motor.invariantes.flatMap(({ nombre, seCumple }) => (seCumple(estado) ? [] : [nombre]));

describe('las reglas de las tablas', () => {
  it.each(['listas', 'lineal', 'robin-hood', 'control'] as const)(
    'se cumplen en una de %s bien hecha, y notan que la cuenta no sea la de verdad',
    (estrategia) => {
      const estado = tablaCon(estrategia);
      expect(rotas(estado)).toEqual([]);
      expect(rotas(con(estado, { n: 11 }))).toEqual([CUENTA]);
    },
  );

  it('con bytes de control, notan que uno no sea el de su clave', () => {
    const estado = tablaCon('control');
    const { datos } = estado;
    const { tabla } = datos.cabecera;
    const [clave = 0] = clavesDe(datos, tabla);
    const sitio = rango(0, 16).find((una) => claveEn(datos.memoria, tabla, una) === clave) ?? 0;
    const otra = (etiquetaDe(datos.forma, clave) + 1) % 128;
    expect(rotas(con(estado, { cambios: { [(tabla.control ?? 0) + sitio]: otra } }))).toContain(ETIQUETA);
  });

  it.each(['lineal', 'robin-hood', 'control'] as const)(
    'en una de %s, notan que no quede sitio',
    (estrategia) => {
      const estado = tablaCon(estrategia);
      const { datos } = estado;
      const { tabla } = datos.cabecera;
      const libres = rango(0, 16).filter((una) => claveEn(datos.memoria, tabla, una) === null);
      const cambios: Record<number, number> = {};
      for (const [orden, una] of libres.entries()) {
        cambios[direccionDeCasilla(tabla, una)] = 1000 + orden;
        if (tabla.control !== null) cambios[tabla.control + una] = etiquetaDe(datos.forma, 1000 + orden);
      }
      expect(rotas(con(estado, { cambios }))).toContain(SITIO);
    },
  );

  it('en Robin Hood, notan un hueco delante de una clave que está lejos, y dos vecinas cambiadas', () => {
    const estado = tablaCon('robin-hood');
    const { datos } = estado;
    const { tabla } = datos.cabecera;
    const enLa = (una: number): number => claveEn(datos.memoria, tabla, una) ?? VACIA;
    const donde = (una: number): number => direccionDeCasilla(tabla, una);
    const loNotan = (cambiar: (una: number) => Readonly<Record<number, number>>): number =>
      rango(0, 15).filter((una) => rotas(con(estado, { cambios: cambiar(una) })).includes(ROBIN)).length;
    expect(loNotan((una) => ({ [donde(una)]: VACIA }))).toBeGreaterThan(0);
    expect(
      loNotan((una) =>
        // Con la de delante ocupada, lo que falla son las distancias y no el hueco.
        una === 0 || [una - 1, una, una + 1].some((cual) => enLa(cual) === VACIA)
          ? {}
          : { [donde(una)]: enLa(una + 1), [donde(una + 1)]: enLa(una) },
      ),
    ).toBeGreaterThan(0);
  });
});
