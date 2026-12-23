import { expect, test } from 'vitest';
import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import { lamina } from './esquemas.ts';

const con = (campos: Partial<Pieza>) => ({
  id: 'lam-cache',
  titulo: 'Una caché',
  pregunta: '¿Dónde está cada línea?',
  omite: ['Los tiempos.'],
  fuentes: [{ recurso: 'r-1', lugar: 'p. 1' }],
  piezas: [
    { id: 'l1', padre: null, nombre: 'L1', categoria: 'implementacion', queEs: 'q', porQue: 'p', ...campos },
  ],
  relaciones: [],
  recorridos: [],
});

test('una pieza puede decir cuánto cabe en ella y qué trozo ocupa', () => {
  const datos = con({
    cabida: [
      { cuantos: 64, de: 'conjuntos' },
      { cuantos: 8, de: 'vías' },
    ],
    ocupa: { regla: 'bits de la dirección', desde: 6, hasta: 11 },
  });
  expect(lamina.parse(datos)).toEqual(datos);
  const enHexadecimal = con({ ocupa: { regla: 'direcciones', desde: '0x0', hasta: '0xffff' } });
  expect(lamina.parse(enHexadecimal)).toEqual(enHexadecimal);
});

test('una pieza cuenta lo que le puede pasar, con su recorrido y su fuente', () => {
  const datos = con({
    casos: [
      { cuando: 'Está llena', pasa: 'El despacho se para.' },
      {
        cuando: 'Falta la línea',
        pasa: 'La pide a la L2.',
        recorrido: 'carga',
        cita: { recurso: 'r-1', lugar: 'p. 1' },
      },
    ],
  });
  expect(lamina.parse(datos)).toEqual(datos);
});

test('una pieza dice de qué está hecha y qué la sujeta a su vecina', () => {
  const datos = con({
    material: 'cobre',
    union: { a: 'placa', con: 'soldadura', explicacion: 'Por el estaño pasa la corriente.' },
  });
  expect(lamina.parse(datos)).toEqual(datos);
});

test.each([
  ['una cabida sin nada', { cabida: [] }],
  ['una cabida sin nombre', { cabida: [{ cuantos: 8 }] }],
  ['un sitio en decimal y entre comillas', { ocupa: { regla: 'bits', desde: '6', hasta: 11 } }],
  ['un trozo sin final', { ocupa: { regla: 'bits', desde: 6 } }],
  ['un caso que no dice qué pasa', { casos: [{ cuando: 'Está llena' }] }],
  ['un material que no hay', { material: 'mithril' }],
  ['una unión que no hay', { union: { a: 'placa', con: 'chicle', explicacion: 'Se pega.' } }],
  ['un campo que no existe', { capacidad: 8 }],
])('rechaza %s', (_, campos) => {
  const datos = con({});
  const [pieza] = datos.piezas;
  expect(lamina.safeParse(datos).success).toBe(true);
  expect(lamina.safeParse({ ...datos, piezas: [{ ...pieza, ...campos }] }).success).toBe(false);
});
