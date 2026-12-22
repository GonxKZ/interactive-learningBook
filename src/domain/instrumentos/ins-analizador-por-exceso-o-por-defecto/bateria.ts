/** Las doce funciones del instrumento. Seis usan una variable sin valor con alguna entrada y seis, con ninguna. */
import type { Condicion, Entrada, Funcion, Sentencia } from './funcion.ts';

const entrada = (nombre: string, desde: number, hasta: number, prueba: number): Entrada => ({
  nombre,
  desde,
  hasta,
  prueba,
});
const asigna = (valor: number): Sentencia => ({ tipo: 'asigna', valor });
const usa: Sentencia = { tipo: 'usa' };
const devuelve = (valor: number): Sentencia => ({ tipo: 'devuelve', valor });
const si = (
  condicion: Condicion,
  entonces: readonly Sentencia[],
  sino: readonly Sentencia[] = [],
): Sentencia => ({ tipo: 'si', condicion, entonces, sino });
const menor = (variable: string, valor: number): Condicion => ({ variable, signo: '<', valor });
const desde = (variable: string, valor: number): Condicion => ({ variable, signo: '>=', valor });

const grados = entrada('grados', -10, 40, 8);

export const BATERIA: readonly Funcion[] = [
  {
    id: 'abrigo',
    nombre: 'abrigo',
    variable: 'capas',
    entradas: [grados],
    cuerpo: [si(menor('grados', 15), [asigna(2)]), si(menor('grados', 15), [usa]), devuelve(0)],
  },
  {
    id: 'abrigo-con-funcion',
    nombre: 'abrigo_2',
    variable: 'capas',
    entradas: [grados],
    cuerpo: [
      si(menor('grados', 15), [asigna(2)]),
      si({ ...menor('grados', 15), detras: 'hace_frio' }, [usa]),
      devuelve(0),
    ],
  },
  {
    id: 'abrigo-hasta-veinte',
    nombre: 'abrigo_3',
    variable: 'capas',
    entradas: [grados],
    cuerpo: [si(menor('grados', 15), [asigna(2)]), si(menor('grados', 20), [usa]), devuelve(0)],
  },
  {
    id: 'billete',
    nombre: 'billete',
    variable: 'euros',
    entradas: [entrada('edad', 0, 99, 30)],
    cuerpo: [si(menor('edad', 12), [asigna(1)], [asigna(2)]), usa],
  },
  {
    id: 'descuento',
    nombre: 'descuento',
    variable: 'euros',
    entradas: [entrada('edad', 0, 99, 8)],
    cuerpo: [si(menor('edad', 18), [asigna(5)], [si(desde('edad', 65), [asigna(3)])]), usa],
  },
  {
    id: 'turno',
    nombre: 'turno',
    variable: 'numero',
    entradas: [entrada('hora', 0, 23, 9)],
    cuerpo: [si(menor('hora', 12), [asigna(1)]), si(desde('hora', 12), [asigna(2)]), usa],
  },
  {
    id: 'turno-con-hueco',
    nombre: 'turno_2',
    variable: 'numero',
    entradas: [entrada('hora', 0, 23, 9)],
    cuerpo: [si(menor('hora', 12), [asigna(1)]), si(desde('hora', 13), [asigna(2)]), usa],
  },
  {
    id: 'termometro',
    nombre: 'termometro',
    variable: 'lectura',
    entradas: [],
    cuerpo: [{ tipo: 'presta', a: 'medir', escribe: true }, usa],
  },
  {
    id: 'termometro-roto',
    nombre: 'termometro_2',
    variable: 'lectura',
    entradas: [],
    cuerpo: [{ tipo: 'presta', a: 'mostrar', escribe: false }, usa],
  },
  {
    id: 'propina',
    nombre: 'propina',
    variable: 'euros',
    entradas: [entrada('cuenta', 0, 50, 20)],
    cuerpo: [usa],
  },
  {
    id: 'puntos',
    nombre: 'puntos',
    variable: 'total',
    entradas: [entrada('goles', 0, 9, 3)],
    cuerpo: [asigna(0), si(desde('goles', 1), [asigna(3)]), usa],
  },
  {
    id: 'tarifa',
    nombre: 'tarifa',
    variable: 'euros',
    entradas: [entrada('dia', 0, 6, 1), entrada('hora', 0, 23, 10)],
    cuerpo: [si(menor('dia', 5), [si(menor('hora', 22), [asigna(1)])], [asigna(2)]), usa],
  },
];
