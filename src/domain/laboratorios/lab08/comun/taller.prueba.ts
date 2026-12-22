/** Lo que se lee en cualquier mesa: qué va a pasar, qué ha pasado y cómo están las piezas comunes. */
import { describe, expect, it } from 'vitest';
import type { Accion } from './marcha.ts';
import { motorDeCajones } from './_pruebas/cajones.ts';
import { LINEAS_A_LA_VISTA, accesosEn, lineasDeTramos } from './piezas.ts';

const PASO: Accion<number> = { tipo: 'paso' };
const TERMINAR: Accion<number> = { tipo: 'terminar' };
const ENFRIAR: Accion<number> = { tipo: 'enfriar' };
const pedir = (operacion: number): Accion<number> => ({ tipo: 'pedir', operacion });

const { describir, narrar, examinar, reducir, piezas, reloj } = motorDeCajones;
const iniciar = (programa: readonly number[], lineas = 4) => motorDeCajones.iniciar({ programa, lineas });
type Estado = ReturnType<typeof iniciar>;

const tras = (estado: Estado, ...acciones: readonly Accion<number>[]): Estado =>
  acciones.reduce((antes, accion) => reducir(antes, accion).estado, estado);
const oir = (estado: Estado, accion: Accion<number>): readonly string[] =>
  reducir(estado, accion).sucesos.map((suceso) => narrar(suceso).texto);

describe('lo que se dice antes de hacer algo', () => {
  it('nombra la operación al empezarla y solo el paso cuando ya está en marcha', () => {
    const inicio = iniciar([1, 3, 9]);
    expect(describir(PASO, inicio)).toBe('Abrir el cajón 1: lee la etiqueta');
    expect(describir(TERMINAR, inicio)).toBe('Abrir el cajón 1 de una vez');
    const aMedias = tras(inicio, PASO);
    expect(describir(PASO, aMedias)).toBe('Mira el fondo');
    expect(describir(TERMINAR, aMedias)).toBe('Termina de abrir el cajón 1');
    const vacio = tras(inicio, TERMINAR);
    expect(describir(PASO, vacio)).toBe('Abrir el cajón 3');
    const imposible = tras(vacio, TERMINAR);
    expect(describir(PASO, imposible)).toBe('Abrir el cajón 9');
    const final = tras(imposible, PASO);
    expect(describir(PASO, final)).toBe('No queda ninguna operación');
    expect(describir(TERMINAR, final)).toBe('No queda ninguna operación');
    expect(describir(pedir(2), final)).toBe('Pide abrir el cajón 2');
    expect(describir(ENFRIAR, final)).toBe('Otro programa ocupa la caché');
  });
});

describe('lo que se cuenta después', () => {
  it('cada paso, las líneas que trae y lo que ha costado la operación', () => {
    const inicio = iniciar([1, 1, 3]);
    expect(oir(inicio, PASO)).toEqual([
      'Toca abrir el cajón 1.',
      'La etiqueta dice dónde mirar.',
      'La línea 0x140 no estaba en la caché y llega de la memoria.',
    ]);
    expect(oir(tras(inicio, PASO), PASO)).toEqual([
      'Está abierto.',
      'El cajón 1 está abierto. Ha costado 1 comparación, 1 salto de puntero y 1 línea, con 1 fallo de caché.',
    ]);
    expect(oir(tras(inicio, TERMINAR), TERMINAR).at(-1)).toBe(
      'El cajón 1 está abierto. Ha costado 1 comparación, 1 salto de puntero y 1 línea que ya estaba en la caché.',
    );
    expect(oir(tras(inicio, TERMINAR, TERMINAR), PASO)).toEqual([
      'Toca abrir el cajón 3.',
      'El cajón 3 está vacío. Ha costado 0 comparaciones, 0 saltos de puntero y 0 líneas.',
    ]);
  });

  it('al terminar de una vez no señala lo que aparece y desaparece por el camino', () => {
    const señaladas = (estado: Estado, accion: Accion<number>): readonly (readonly string[])[] =>
      reducir(estado, accion).sucesos.flatMap((suceso) =>
        suceso.tipo === 'paso' ? [narrar(suceso).piezas ?? []] : [],
      );
    const inicio = iniciar([1]);
    expect(señaladas(inicio, TERMINAR)).toEqual([['cajon-1'], ['cajon-1']]);
    // Paso a paso se ve la llave, y también si ya estaba puesta cuando se pide terminar.
    expect(señaladas(inicio, PASO)).toEqual([['cajon-1', 'llave']]);
    expect(señaladas(tras(inicio, PASO), TERMINAR)).toEqual([['cajon-1', 'llave']]);
  });

  it('varias líneas a la vez, en plural', () => {
    expect(narrar({ tipo: 'trae', lineas: [0x100, 0x180] })).toEqual({
      texto: 'Las líneas 0x100 y 0x180 no estaban en la caché y llegan de la memoria.',
      piezas: ['memoria/linea-100', 'memoria/linea-180'],
    });
    const cuentas = {
      comparaciones: 2,
      fallos: 0,
      lecturas: 3,
      escrituras: 0,
      saltos: 0,
      lineas: 2,
      bytesUtiles: 8,
      bytesTraidos: 128,
    };
    expect(narrar({ tipo: 'termina', operacion: 1, resultado: 'abierto', cuentas })).toEqual({
      texto:
        'El cajón 1 está abierto. Ha costado 2 comparaciones, 0 saltos de puntero y 2 líneas que ya estaban en la caché.',
      piezas: ['operacion'],
    });
  });

  it('lo que pide el lector, se pueda o no', () => {
    const inicio = iniciar([]);
    expect(oir(inicio, pedir(2))).toEqual(['Queda la primera de la lista: abrir el cajón 2.']);
    expect(oir(inicio, pedir(7))).toEqual(['No se puede abrir el cajón 7. Solo hay 4 cajones.']);
    expect(oir(inicio, PASO)).toEqual(['La lista de operaciones está vacía. Pide una para seguir.']);
    expect(oir(inicio, ENFRIAR)).toEqual(['La caché ya no guardaba ninguna línea de esta estructura.']);
    expect(oir(tras(iniciar([1]), TERMINAR), ENFRIAR)).toEqual([
      'Otro programa llena la caché con sus datos y echa 1 línea. Lo que se vuelva a usar habrá que traerlo otra vez.',
    ]);
  });

  it('el reloj cuenta líneas traídas', () => {
    const estado = tras(iniciar([1, 2]), TERMINAR, TERMINAR);
    expect(reloj?.momento(estado)).toBe(2);
    expect(reloj?.describir(2)).toBe('2 líneas traídas');
    expect(reloj?.describir(1)).toBe('1 línea traída');
  });
});

describe('las piezas comunes', () => {
  it('son la operación, las cuentas, la memoria y la caché, con la estructura en medio', () => {
    expect(piezas(iniciar([]))).toEqual([
      'operacion',
      'cajon-0',
      'cajon-1',
      'cajon-2',
      'cajon-3',
      'cuentas',
      'memoria',
      'cache',
    ]);
  });

  it('la operación dice por dónde va, cómo ha acabado y qué viene detrás', () => {
    const inicio = iniciar([1, 2]);
    expect(examinar(inicio, 'operacion')).toMatchObject({
      padre: null,
      nombre: 'La operación',
      valor: 'Ninguna todavía',
      explicacion: 'Después toca abrir el cajón 1.',
      cifras: [
        { nombre: 'Terminadas', valor: '0' },
        { nombre: 'En la lista', valor: '2' },
      ],
    });
    expect(examinar(tras(inicio, PASO), 'operacion')).toMatchObject({
      valor: 'Abrir el cajón 1, paso 1 de 2',
      explicacion: 'Después toca abrir el cajón 2.',
    });
    expect(examinar(tras(inicio, TERMINAR), 'operacion')).toMatchObject({
      valor: 'Abrir el cajón 1, terminada',
      explicacion: 'El cajón 1 está abierto. Después toca abrir el cajón 2.',
    });
    expect(examinar(tras(inicio, TERMINAR, TERMINAR), 'operacion')?.explicacion).toBe(
      'El cajón 2 está abierto. No hay ninguna esperando.',
    );
  });

  it('las cuentas llevan las de ahora, el total y la media', () => {
    const inicio = iniciar([1, 3]);
    expect(examinar(inicio, 'cuentas')).toMatchObject({
      padre: null,
      nombre: 'Lo que cuesta',
      valor: '0 lecturas y 0 escrituras',
      explicacion: 'La operación aún no ha tocado la memoria.',
      partes: ['cuentas/comparaciones', 'cuentas/saltos', 'cuentas/lineas', 'cuentas/fallos'],
    });
    expect(examinar(inicio, 'cuentas/saltos')).toMatchObject({ valor: '0', cifras: [], padre: 'cuentas' });
    const una = tras(inicio, TERMINAR);
    expect(examinar(una, 'cuentas')).toMatchObject({
      valor: '2 lecturas y 0 escrituras',
      explicacion: 'La operación usa 16 bytes de los 64 que hay en las líneas que toca.',
    });
    const dos = tras(una, TERMINAR);
    expect(
      ['comparaciones', 'saltos', 'lineas', 'fallos'].map((id) => examinar(una, `cuentas/${id}`)?.valor),
    ).toEqual(['1', '1', '1', '1']);
    expect(examinar(dos, 'cuentas/saltos')).toMatchObject({
      nombre: 'Saltos de puntero',
      valor: '0',
      termino: 'persecucion-de-punteros',
      cifras: [
        { nombre: 'En las operaciones terminadas', valor: '1' },
        { nombre: 'De media en cada una', valor: '0,5' },
      ],
      relaciones: [{ tipo: 'describe', hacia: 'operacion' }],
    });
    expect(examinar(dos, 'cuentas/comparaciones')).not.toHaveProperty('termino');
    expect(examinar(dos, 'cuentas/otra-cosa')).toBeNull();
  });

  it('la caché dice cuánto tiene dentro, qué forma tiene y por qué ha fallado', () => {
    const { nombre, valor, explicacion, cifras } =
      examinar(tras(iniciar([1, 2, 1], 1), TERMINAR, TERMINAR, TERMINAR), 'cache') ?? {};
    expect({ nombre, valor, cifras }).toEqual({
      nombre: 'La caché',
      valor: '1 línea de 1',
      cifras: [
        { nombre: 'Aciertos', valor: '3', categoria: 'ilustracion' },
        { nombre: 'Fallos de primera vez', valor: '2', categoria: 'ilustracion' },
        { nombre: 'Fallos de capacidad', valor: '1', categoria: 'ilustracion' },
        { nombre: 'Fallos de conflicto', valor: '0', categoria: 'ilustracion' },
      ],
    });
    expect(explicacion).toBe(
      'Guarda copias de las últimas líneas que se han usado: 64 bytes en 1 conjunto de 1 vía. Un acceso a una línea que está aquí no sale del núcleo.',
    );
  });

  it('la memoria enseña cada línea, quién vive en ella, si está en la caché y cuánto se ha usado', () => {
    const estado = tras(iniciar([1, 2]), PASO);
    expect(examinar(estado, 'memoria')).toMatchObject({
      padre: null,
      nombre: 'La memoria',
      valor: '1 línea tocada de 4',
      partes: ['memoria/linea-100', 'memoria/linea-140', 'memoria/linea-180', 'memoria/linea-1c0'],
      relaciones: [{ tipo: 'alimenta', hacia: 'cache' }],
    });
    expect(examinar(estado, 'memoria/linea-140')).toMatchObject({
      padre: 'memoria',
      nombre: 'Línea 0x140',
      valor: 'En la caché, 1 acceso',
      explicacion:
        'Son los 64 bytes que van de 0x140 a 0x17f. La caché los tiene todos desde que alguien pidió uno de ellos.',
      termino: 'linea-de-cache',
      cifras: [
        { nombre: 'Bytes usados en esta operación', valor: '8 de 64' },
        { nombre: 'En esta operación', valor: '1 lectura' },
        { nombre: 'Último acceso', valor: 'el 1.º de la operación 1' },
      ],
      relaciones: [
        { tipo: 'posee', matiz: 'guarda', hacia: 'cajon-1' },
        { tipo: 'alimenta', hacia: 'cache' },
      ],
    });
    expect(examinar(estado, 'memoria/linea-100')).toMatchObject({
      valor: 'Solo en la memoria, 0 accesos',
      explicacion:
        'Son los 64 bytes que van de 0x100 a 0x13f. Leer cualquiera de ellos obliga a traerlos todos.',
      cifras: [{ nombre: 'Bytes usados en esta operación', valor: '0 de 64' }],
      relaciones: [{ tipo: 'posee', hacia: 'cajon-0' }],
    });
    for (const id of [
      'memoria/linea-200',
      'memoria/linea-0140',
      'memoria/linea-',
      'memoria/linea-zz',
      'nada',
    ])
      expect(examinar(estado, id)).toBeNull();
  });
});

describe('los tramos de memoria', () => {
  const acceso = (direccion: number, bytes: number) =>
    ({ tipo: 'escritura', direccion, bytes, salto: false }) as const;

  it('un acceso toca un tramo si comparten algún byte', () => {
    const traza = [acceso(0, 4), acceso(4, 4), acceso(8, 8), acceso(16, 1)];
    expect(accesosEn(traza, { desde: 4, bytes: 8 })).toEqual([acceso(4, 4), acceso(8, 8)]);
  });

  it('sus líneas salen una vez y en orden', () => {
    const tramos = [
      { desde: 130, bytes: 70 },
      { desde: 0, bytes: 64 },
      { desde: 100, bytes: 40 },
    ];
    expect(lineasDeTramos(tramos, 64)).toEqual([0, 64, 128, 192]);
  });

  it('caben a la vista 64 líneas', () => {
    expect(LINEAS_A_LA_VISTA).toBe(64);
  });
});
