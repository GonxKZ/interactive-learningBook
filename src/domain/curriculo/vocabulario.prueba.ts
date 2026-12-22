import { describe, expect, test } from 'vitest';
import { crearVocabulario } from './vocabulario.ts';

const buscar = crearVocabulario([
  { id: 'espacio-de-direcciones', nombres: ['espacio de direcciones'] },
  { id: 'puntero-colgante', nombres: ['puntero colgante', 'referencia colgante'] },
  { id: 'nucleo', nombres: ['núcleo'] },
  { id: 'nucleo-del-sistema', nombres: ['núcleo del sistema'] },
  { id: 'nucleo-del-sistema-operativo', nombres: ['núcleo del sistema operativo'] },
  { id: 'raiz-comun', nombres: ['raíz común'] },
  { id: 'puntero-a-funcion', nombres: ['puntero a función'] },
]);
const en = (texto: string): readonly string[] =>
  buscar({ texto, linea: 1 }).map(({ termino, palabra }) => `${termino}: ${palabra}`);

describe('crearVocabulario', () => {
  test.each([
    ['tal como se llama', 'Cada proceso tiene su espacio de direcciones.', 'espacio de direcciones'],
    ['en plural', 'Hay dos espacios de direcciones.', 'espacios de direcciones'],
    ['con mayúscula', 'Espacio de direcciones, decimos.', 'Espacio de direcciones'],
    ['partido entre dos líneas', 'Su espacio de\ndirecciones.', 'espacio de direcciones'],
  ])('lo encuentra %s', (_, texto, palabra) => {
    expect(en(texto)).toEqual([`espacio-de-direcciones: ${palabra}`]);
  });

  test('reconoce sus otros nombres y los plurales en -es y -ces', () => {
    expect(en('una referencia colgante')).toEqual(['puntero-colgante: referencia colgante']);
    expect(en('dos raíces comunes')).toEqual(['raiz-comun: raíces comunes']);
    expect(en('los punteros a funciones')).toEqual(['puntero-a-funcion: punteros a funciones']);
  });

  test('donde caben varios gana el más largo, y cada trozo se cuenta una vez', () => {
    expect(en('el núcleo del sistema operativo y el núcleo del sistema')).toEqual([
      'nucleo-del-sistema-operativo: núcleo del sistema operativo',
      'nucleo-del-sistema: núcleo del sistema',
    ]);
  });

  test('no busca los de una sola palabra, que casi siempre son palabras corrientes', () => {
    expect(en('el núcleo de la cuestión')).toEqual([]);
  });

  test('un signo en medio los separa', () => {
    expect(en('Es un puntero. Colgante, además. Y espacio de, direcciones')).toEqual([]);
    expect(en('puntero (colgante)')).toEqual([]);
  });

  test('no confunde una palabra más larga ni un nombre a medias', () => {
    expect(en('puntero colgantemente')).toEqual([]);
    expect(en('el espacio de')).toEqual([]);
  });

  test('da la línea de cada mención', () => {
    const menciones = buscar({ texto: 'Uno\ndos puntero colgante\n\ny espacio de direcciones', linea: 10 });
    expect(menciones.map(({ linea }) => linea)).toEqual([11, 13]);
  });
});
