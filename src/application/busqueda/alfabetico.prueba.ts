import { describe, expect, it } from 'vitest';
import { nombrado } from './_pruebas/libro-pequeno.ts';
import { LETRAS, indiceAlfabetico, letraDe, paraOrdenar } from './alfabetico.ts';

describe('dónde se busca un título', () => {
  it('por su primera palabra con significado: el artículo pasa detrás', () => {
    expect(paraOrdenar('El muro de memoria')).toBe('muro de memoria, El');
    expect(paraOrdenar('La TLB por dentro')).toBe('TLB por dentro, La');
    expect(paraOrdenar('Una caché para las traducciones')).toBe('caché para las traducciones, Una');
    expect(paraOrdenar('Las seis palabras que aún se giran')).toBe('seis palabras que aún se giran, Las');
  });

  it('no da la vuelta a una frase ni a una cifra', () => {
    for (const titulo of [
      'Las siete palabras que ya no se giran',
      'Un acceso es un punto en el espacio y en el tiempo',
      'El 6,5 en 32 bits',
      'El',
    ]) {
      expect(paraOrdenar(titulo)).toBe(titulo);
    }
    expect(paraOrdenar('línea de caché')).toBe('línea de caché');
  });

  it('si lleva signos delante no se le quita nada, y se busca por la primera letra', () => {
    expect(paraOrdenar('¿Qué es un proceso?')).toBe('¿Qué es un proceso?');
    expect(letraDe('¿Qué es un proceso?')).toBe('Q');
    expect(letraDe('«volatile» en C')).toBe('V');
  });

  it('un artículo solo es un nombre como otro', () => {
    expect(paraOrdenar('La')).toBe('La');
    expect(paraOrdenar('Lambda')).toBe('Lambda');
  });

  it('las tildes no hacen otra letra, la eñe sí, y lo que no empieza por letra va al principio', () => {
    expect(letraDe('índice')).toBe('I');
    expect(letraDe('ñandú')).toBe('Ñ');
    expect(letraDe('2PC')).toBe('#');
    expect(letraDe('Übergang')).toBe('U');
    expect(letraDe('')).toBe('#');
    expect(LETRAS).toHaveLength(28);
  });
});

describe('el índice del libro', () => {
  const libro = [
    nombrado('termino:tlb', 'TLB', {
      alias: ['translation lookaside buffer'],
      contexto: 'Término, en inglés translation lookaside buffer',
    }),
    nombrado('termino:linea', 'línea de caché', {
      alias: ['cache line'],
      contexto: 'Término, en inglés cache line',
    }),
    nombrado('termino:raii', 'RAII', { contexto: 'Término, en inglés RAII' }),
    nombrado('capitulo:tlb', 'La TLB', { alias: ['2·9'], contexto: 'Capítulo 2·9' }),
    nombrado('seccion:tlb#dentro', 'Por dentro', { contexto: '2·9 La TLB' }),
    nombrado('pieza:lam-tlb#vpn', 'Número de página', { contexto: 'Pieza de «La TLB»' }),
    nombrado('recurso:x', 'Paging', { contexto: 'Kilburn, 1962' }),
    nombrado('hito:ms-1962', 'El Atlas', { contexto: 'Historia, 1962' }),
  ];

  it('va por letras y, dentro de cada una, por orden alfabético', () => {
    expect(
      indiceAlfabetico(libro).map(({ letra, renglones }) => [letra, renglones.map(({ nombre }) => nombre)]),
    ).toEqual([
      ['A', ['Atlas, El']],
      ['C', ['cache line']],
      ['L', ['línea de caché']],
      ['R', ['RAII']],
      ['T', ['TLB', 'TLB, La', 'translation lookaside buffer']],
    ]);
  });

  it('un nombre en inglés manda al español, y si es el mismo no se repite', () => {
    const [, c] = indiceAlfabetico(libro);
    expect(c?.renglones).toEqual([
      { nombre: 'cache line', elemento: 'termino:linea', vease: 'línea de caché', detalle: '', lugar: '' },
    ]);
  });

  it('los plurales no ocupan otro renglón: caerían justo al lado', () => {
    const direccion = nombrado('termino:direccion', 'dirección', {
      alias: ['direcciones', 'Dirección', 'address', 'addresses', 'virtual addresses', 'virtual address'],
      contexto: 'Término, en inglés address',
    });
    const nombres = indiceAlfabetico([direccion]).flatMap(({ renglones }) =>
      renglones.map(({ nombre }) => nombre),
    );
    expect(nombres).toEqual(['address', 'dirección', 'virtual addresses']);
  });

  it('cada renglón dice dónde está', () => {
    const [a] = indiceAlfabetico(libro);
    expect(a?.renglones).toEqual([
      { nombre: 'Atlas, El', elemento: 'hito:ms-1962', vease: null, detalle: '', lugar: '1962' },
    ]);
  });

  it('un libro vacío tiene un índice vacío', () => {
    expect(indiceAlfabetico([])).toEqual([]);
  });
});
