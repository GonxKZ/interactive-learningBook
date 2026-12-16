import { describe, expect, it } from 'vitest';
import type { ClaseDeElemento, Elemento } from '#dominio/conexiones/conexiones.ts';
import { LIBRO, nombrado } from './_pruebas/libro-pequeno.ts';
import { prepararMotor } from './motor.ts';
import type { Nombrado } from './nombrados.ts';

const motor = prepararMotor(LIBRO);
const buscar = (texto: string, clases: readonly ClaseDeElemento[] = [], maximo = 50): readonly Elemento[] =>
  motor.buscar({ texto, clases, maximo }).map((hallazgo) => hallazgo.elemento);
const primero = (texto: string): Elemento | undefined => buscar(texto)[0];
/** El primer resultado en un libro hecho a propósito para una prueba. */
const primeroEn = (libro: readonly Nombrado[], texto: string): Elemento | undefined =>
  prepararMotor(libro).buscar({ texto, clases: [], maximo: 1 })[0]?.elemento;

describe('lo que se llama así gana a lo que lo menciona', () => {
  it('el término TLB va antes que la lámina que lo lleva en el título', () => {
    const encontrados = buscar('tlb');
    expect(encontrados[0]).toBe('termino:tlb');
    expect(encontrados.indexOf('termino:tlb')).toBeLessThan(encontrados.indexOf('lamina:lam-tlb'));
  });

  it('un título que es la consulta entera va antes que uno que además dice otras cosas', () => {
    const encontrados = buscar('memoria virtual');
    expect(encontrados[0]).toBe('termino:memoria-virtual');
    expect(encontrados.indexOf('termino:memoria-virtual')).toBeLessThan(encontrados.indexOf('mito:8'));
  });

  it('quien escribe un título entero, con sus palabras pequeñas, va a lo que se titula así', () => {
    const libro = [
      nombrado('termino:muro-de-memoria', 'muro de memoria'),
      nombrado('capitulo:cache', 'El muro de memoria'),
    ];
    expect(primeroEn(libro, 'el muro de memoria')).toBe('capitulo:cache');
    expect(primeroEn(libro, 'muro de memoria')).toBe('termino:muro-de-memoria');
  });

  it('lo que lleva el nombre en el título va antes que la obra que lo lleva como autor', () => {
    expect(buscar('tomasulo')).toEqual([
      'hito:ms-1967-tomasulo-ooo',
      'recurso:tomasulo-1967-multiple-arithmetic-units',
    ]);
  });
});

describe('el capítulo que explica un término gana a los que lo usan', () => {
  it('tras el término viene el capítulo que lo explica, aunque su título no lo diga', () => {
    const encontrados = buscar('tlb');
    expect(encontrados.slice(0, 2)).toEqual(['termino:tlb', 'capitulo:tlb']);
    expect(encontrados.indexOf('capitulo:tlb')).toBeLessThan(
      encontrados.indexOf('capitulo:medir-la-memoria'),
    );
  });

  it('también por el nombre inglés del término', () => {
    expect(buscar('virtual memory').slice(0, 2)).toEqual([
      'termino:memoria-virtual',
      'capitulo:memoria-virtual',
    ]);
  });
});

describe('cualquier forma de escribirlo', () => {
  it.each([
    'línea de caché',
    'linea de cache',
    'LINEA DE CACHE',
    'cache line',
    'líneas de caché',
    'cache lines',
  ])('«%s» lleva a la línea de caché', (texto) => {
    expect(primero(texto)).toBe('termino:linea-de-cache');
  });

  it('«vtable» encuentra «tabla virtual» aunque nadie lo haya escrito así', () => {
    expect(primero('vtable')).toBe('termino:tabla-virtual');
  });

  it('«vtable» se lee como «virtual table» entero, no como «table» con una errata', () => {
    const [hallazgo] = motor.buscar({ texto: 'vtable', clases: [], maximo: 1 });
    expect(hallazgo?.extracto).toEqual([
      { texto: 'virtual', coincide: true },
      { texto: ' ', coincide: false },
      { texto: 'table', coincide: true },
    ]);
  });

  it('«sharing falso» encuentra «false sharing»', () => {
    expect(primero('sharing falso')).toBe('termino:comparticion-falsa');
  });

  it('cada trozo de un nombre escrito junto encuentra el nombre: «swiss» y «table» en «SwissTable»', () => {
    expect(buscar('swiss')).toContain('lamina:lam-swisstable');
    expect(buscar('table ')).toContain('lamina:lam-swisstable');
    expect(primero('swiss table')).toBe('lamina:lam-swisstable');
  });

  it('el orden de las palabras no importa', () => {
    expect(primero('virtual tabla')).toBe('termino:tabla-virtual');
  });

  it.each([
    ['tbl', 'termino:tlb'],
    ['memroia virtual', 'termino:memoria-virtual'],
    ['compartcion falsa', 'termino:comparticion-falsa'],
    ['lamprot', 'recurso:lamport-1978-time-clocks'],
  ] as const)('una errata, «%s», no deja sin respuesta', (texto, esperado) => {
    expect(primero(texto)).toBe(esperado);
  });

  it('el inglés británico encuentra el americano, aunque las dos formas estén en el libro', () => {
    const libro = [
      nombrado('termino:comportamiento-indefinido', 'comportamiento indefinido', {
        alias: ['undefined behavior'],
      }),
      nombrado('recurso:p2795', 'Erroneous behaviour for uninitialized reads'),
      nombrado('recurso:taming-ub', 'Taming Undefined Behavior in LLVM'),
    ];
    expect(primeroEn(libro, 'undefined behaviour')).toBe('termino:comportamiento-indefinido');
  });

  it('una palabra bien escrita no trae a las que se le parecen: «pila» no es «fila»', () => {
    expect(buscar('pila')).toEqual(['termino:pila']);
    expect(buscar('pila ')).toEqual(['termino:pila']);
    expect(primero('pilq')).toBe('termino:pila');
  });

  it('una palabra más lejos que el número de erratas admitido no sale, aunque tenga el mismo largo', () => {
    expect(buscar('lamprot')).toEqual(['recurso:lamport-1978-time-clocks']);
  });

  it('las cifras no admiten erratas: 1978 no es 1968', () => {
    expect(buscar('1978')).toEqual(['recurso:lamport-1978-time-clocks']);
  });

  it('se encuentra por el número del capítulo y del mito', () => {
    expect(primero('2·8')).toBe('capitulo:tlb');
    expect(primero('2.8')).toBe('capitulo:tlb');
    expect(primero('mito 8')).toBe('mito:8');
  });

  it('se encuentra por el autor y el año de una obra', () => {
    expect(primero('lamport 1978')).toBe('recurso:lamport-1978-time-clocks');
    expect(primero('drepper')).toBe('recurso:drepper-2007-memory');
  });
});

describe('mientras se escribe', () => {
  it('la última palabra, a medias, ya encuentra', () => {
    expect(primero('memoria vir')).toBe('termino:memoria-virtual');
    expect(primero('compartición fal')).toBe('termino:comparticion-falsa');
    expect(primero('linea de c')).toBe('termino:linea-de-cache');
  });

  it('con una o dos letras busca los nombres que empiezan así', () => {
    const encontrados = buscar('me');
    expect(encontrados).toEqual(
      expect.arrayContaining(['termino:memoria-virtual', 'capitulo:medir-la-memoria', 'mito:8']),
    );
    expect(encontrados).not.toContain('recurso:drepper-2007-memory');
    expect(encontrados).not.toContain('capitulo:cache');
  });

  it('con una letra sola encuentra también la palabra exacta allí donde esté', () => {
    const encontrados = buscar('c');
    expect(encontrados).toEqual(
      expect.arrayContaining(['seccion:punteros#punteros-en-c', 'termino:linea-de-cache', 'capitulo:tlb']),
    );
    expect(encontrados).not.toContain('capitulo:virtualizacion');
  });

  it('una palabra vacía sola busca los nombres que empiezan por ella, no todo lo que la lleva', () => {
    const encontrados = buscar('la');
    expect(encontrados).toEqual(expect.arrayContaining(['lamina:lam-tlb', 'mito:8']));
    expect(encontrados).not.toContain('capitulo:medir-la-memoria');
  });

  it('una palabra que no está en el libro deja sin respuesta aunque la acompañe una letra', () => {
    expect(buscar('xilófono c')).toEqual([]);
  });

  it('una vez arriba, lo que se busca no se mueve al seguir escribiendo', () => {
    const consulta = 'memoria virtual';
    let llegado = false;
    for (let largo = 1; largo <= consulta.length; largo += 1) {
      const arriba = primero(consulta.slice(0, largo)) === 'termino:memoria-virtual';
      if (llegado) expect(arriba).toBe(true);
      llegado ||= arriba;
    }
    expect(llegado).toBe(true);
  });

  it('una palabra vacía a medias no estropea lo que ya se había encontrado', () => {
    expect(primero('la tlb por dentro')).toBe('lamina:lam-tlb');
  });

  it('una palabra vacía a medias puede ser el principio de otra: «to» camino de «Tomasulo»', () => {
    const libro = [
      nombrado('termino:algoritmo', 'algoritmo'),
      nombrado(
        'hito:ms-1967-tomasulo-ooo',
        'Algoritmo de Tomasulo: renombrado de registros y ejecución fuera de orden',
      ),
    ];
    expect(primeroEn(libro, 'algoritmo de t')).toBe('hito:ms-1967-tomasulo-ooo');
    expect(primeroEn(libro, 'algoritmo de to')).toBe('hito:ms-1967-tomasulo-ooo');
  });

  it('una palabra vacía al final hace falta aunque esté acabada: «asignación de » sigue', () => {
    const libro = [
      nombrado('termino:asignacion', 'asignación'),
      nombrado('termino:asignacion-de-registros', 'asignación de registros'),
    ];
    expect(primeroEn(libro, 'asignación')).toBe('termino:asignacion');
    expect(primeroEn(libro, 'asignación de ')).toBe('termino:asignacion-de-registros');
    expect(primeroEn(libro, 'asignación de r')).toBe('termino:asignacion-de-registros');
  });

  it('a igual parecido, primero lo que lleva también las palabras pequeñas que se han escrito', () => {
    const libro = [
      nombrado('termino:cache-en-linea', 'caché en línea'),
      nombrado('termino:linea-de-cache', 'línea de caché'),
    ];
    expect(primeroEn(libro, 'línea de ')).toBe('termino:linea-de-cache');
    expect(primeroEn(libro, 'línea en ')).toBe('termino:cache-en-linea');
  });
});

describe('lo que devuelve', () => {
  it('sin nada que buscar no hay resultados', () => {
    expect(buscar('')).toEqual([]);
    expect(buscar('   ')).toEqual([]);
    expect(buscar('¿?')).toEqual([]);
  });

  it('lo que no está en el libro no sale', () => {
    expect(buscar('xilófono')).toEqual([]);
  });

  it('solo las clases pedidas', () => {
    expect(buscar('tlb', ['lamina'])).toEqual(['lamina:lam-tlb']);
    expect(buscar('tlb', ['termino', 'capitulo']).every((uno) => /^(termino|capitulo):/u.test(uno))).toBe(
      true,
    );
  });

  it('como mucho los pedidos', () => {
    expect(buscar('tlb', [], 2)).toHaveLength(2);
    expect(buscar('tlb', [], 0)).toEqual([]);
  });

  it('cada resultado lleva su título y su contexto, y resalta lo que coincide en el título', () => {
    const [lamina] = motor.buscar({ texto: 'tlb', clases: ['lamina'], maximo: 1 });
    expect(lamina).toEqual({
      elemento: 'lamina:lam-tlb',
      titulo: 'La TLB por dentro',
      contexto: 'Lámina',
      coincidencia: 'titulo',
      extracto: [
        { texto: 'La ', coincide: false },
        { texto: 'TLB', coincide: true },
        { texto: ' por dentro', coincide: false },
      ],
    });
  });

  it('dice por qué ha salido cada resultado y enseña lo que coincidió', () => {
    const por = (texto: string, elemento: Elemento) =>
      motor.buscar({ texto, clases: [], maximo: 50 }).find((hallazgo) => hallazgo.elemento === elemento);
    expect(por('vptr', 'pieza:lam-objeto#vptr')).toMatchObject({
      coincidencia: 'otro-nombre',
      extracto: [{ texto: 'vptr', coincide: true }],
    });
    expect(por('tlb', 'capitulo:tlb')).toMatchObject({
      coincidencia: 'explica',
      extracto: [{ texto: 'TLB', coincide: true }],
    });
    expect(por('drepper', 'recurso:drepper-2007-memory')).toMatchObject({
      coincidencia: 'datos',
      extracto: [
        { texto: 'Ulrich ', coincide: false },
        { texto: 'Drepper', coincide: true },
      ],
    });
  });
});
