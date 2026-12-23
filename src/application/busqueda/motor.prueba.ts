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

  it('lo que solo comparte las palabras pequeñas no sale', () => {
    // «rincón» podría ser una abreviatura que acaba en «con…», y por eso se mira «confirmación».
    const local = prepararMotor([nombrado('termino:confirmacion-en-grupo', 'confirmación en grupo')]);
    const encontrados = (texto: string) => local.buscar({ texto, clases: [], maximo: 5 });
    expect(encontrados('en un rincón')).toEqual([]);
    expect(encontrados('confirmación en un rincón')).toHaveLength(1);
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

describe('reglas de desempate y casos límite', () => {
  it('un capítulo que explica un término no mezcla palabras de su título para adelantarlo', () => {
    const local = prepararMotor([
      nombrado('termino:complemento-a-dos', 'complemento a dos', { alias: ["two's complement"] }),
      nombrado('capitulo:enteros', 'Cómo se guarda un entero', {
        explica: ['termino:complemento-a-dos'],
      }),
    ]);
    const encontrados = local.buscar({ texto: "two's com", clases: [], maximo: 5 }).map((h) => h.elemento);
    expect(encontrados).toEqual(['termino:complemento-a-dos', 'capitulo:enteros']);
  });

  it('un dato exacto no cuenta como llamarse así ni supera a un título igual', () => {
    const local = prepararMotor([
      nombrado('recurso:obra-autor', 'Otra memoria', { datos: ['Drepper'] }),
      nombrado('recurso:obra-titulo', 'Drepper'),
    ]);
    expect(local.buscar({ texto: 'drepper', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'recurso:obra-titulo',
      'recurso:obra-autor',
    ]);
    expect(local.buscar({ texto: 'dr', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'recurso:obra-titulo',
    ]);
  });

  it('encuentra palabras partidas en dos («lockfree» por «lock-free»)', () => {
    const local = prepararMotor([
      nombrado('termino:sin-cerrojos', 'sin cerrojos', { alias: ['lock-free'] }),
      nombrado('termino:otra-cosa', 'libre de fallos'),
    ]);
    const [hallazgo] = local.buscar({ texto: 'lockfree', clases: [], maximo: 5 });
    expect(hallazgo?.elemento).toBe('termino:sin-cerrojos');
    expect(hallazgo?.extracto).toEqual([
      { texto: 'lock', coincide: true },
      { texto: '-', coincide: false },
      { texto: 'free', coincide: true },
    ]);
  });

  it('distingue entre dos erratas en palabras largas, una en medias y palabra cerrada con espacio', () => {
    const local = prepararMotor([
      nombrado('termino:virtualizacion', 'virtualización'),
      nombrado('termino:puntero', 'puntero'),
    ]);
    // Dos erratas permitidas desde 8 letras, no en palabras de 7 letras.
    expect(local.buscar({ texto: 'virtualzacionx', clases: [], maximo: 5 })[0]?.elemento).toBe(
      'termino:virtualizacion',
    );
    expect(local.buscar({ texto: 'puntero', clases: [], maximo: 5 })[0]?.elemento).toBe('termino:puntero');
    expect(local.buscar({ texto: 'pxntxro', clases: [], maximo: 5 })).toEqual([]);
    // Errata mientras se escribe desde 4 letras, no al cerrarla con espacio ni con 3 letras.
    expect(local.buscar({ texto: 'virtaul', clases: [], maximo: 5 })[0]?.elemento).toBe(
      'termino:virtualizacion',
    );
    expect(local.buscar({ texto: 'virtaul ', clases: [], maximo: 5 })).toEqual([]);
    expect(local.buscar({ texto: 'vri', clases: [], maximo: 5 })).toEqual([]);
    // Palabra abierta sin espacio busca prefijos; cerrada con espacio, no.
    expect(local.buscar({ texto: 'virt', clases: [], maximo: 5 })[0]?.elemento).toBe(
      'termino:virtualizacion',
    );
    expect(local.buscar({ texto: 'virt ', clases: [], maximo: 5 })).toEqual([]);
  });

  it('prefiere el mismo orden, mayor cobertura, nombre más corto y orden alfabético al empatar', () => {
    const porOrden = prepararMotor([
      nombrado('capitulo:al-reves', 'Alfa memoria caché beta'),
      nombrado('capitulo:en-orden', 'Alfa caché memoria beta'),
    ]);
    expect(porOrden.buscar({ texto: 'caché memoria', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual(
      ['capitulo:en-orden', 'capitulo:al-reves'],
    );

    const porCobertura = prepararMotor([
      nombrado('capitulo:largo', 'Memoria rápida en disco duro'),
      nombrado('capitulo:corto', 'Memoria rápida'),
    ]);
    expect(porCobertura.buscar({ texto: 'memoria', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'capitulo:corto',
      'capitulo:largo',
    ]);

    const porEmpate = prepararMotor([nombrado('capitulo:zeta', 'Caché'), nombrado('capitulo:alfa', 'Caché')]);
    expect(porEmpate.buscar({ texto: 'caché', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'capitulo:alfa',
      'capitulo:zeta',
    ]);
  });

  it('sin coincidencias completas devuelve las parciales, y con una completa oculta las parciales', () => {
    const local = prepararMotor([
      nombrado('capitulo:solo-a', 'Semáforo binario'),
      nombrado('capitulo:solo-b', 'Barrera de memoria'),
    ]);
    expect(local.buscar({ texto: 'semáforo barrera', clases: [], maximo: 5 })).toHaveLength(2);

    const conCompleto = prepararMotor([
      nombrado('capitulo:solo-a', 'Semáforo binario'),
      nombrado('capitulo:solo-b', 'Barrera de memoria'),
      nombrado('recurso:ambos', 'Semáforo', { datos: ['Barrera'] }),
    ]);
    expect(
      conCompleto.buscar({ texto: 'semáforo barrera', clases: [], maximo: 5 }).map((h) => h.elemento),
    ).toEqual(['recurso:ambos']);
  });

  it('un título hecho solo de palabras vacías se encuentra y un máximo negativo no devuelve nada', () => {
    const local = prepararMotor([nombrado('capitulo:vacias', 'De la')]);
    expect(local.buscar({ texto: 'de la', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'capitulo:vacias',
    ]);
    expect(local.buscar({ texto: 'de la', clases: [], maximo: -1 })).toEqual([]);
  });

  it('elige el mejor campo del mismo elemento cuando varios coinciden', () => {
    const local = prepararMotor([
      nombrado('termino:registro', 'registro de procesador grande', {
        alias: ['registro', 'otro registro más largo'],
      }),
    ]);
    const [hallazgo] = local.buscar({ texto: 'registro', clases: [], maximo: 1 });
    expect(hallazgo?.coincidencia).toBe('otro-nombre');
    expect(hallazgo?.extracto).toEqual([{ texto: 'registro', coincide: true }]);
  });

  it('en nivel 3 manda la clase antes que el peso del campo, pero en nivel 2 manda la calidad', () => {
    const local = prepararMotor([
      nombrado('termino:cola', 'cola circular', { alias: ['ring buffer'] }),
      nombrado('capitulo:ring', 'Ring buffer'),
    ]);
    expect(local.buscar({ texto: 'ring buffer', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'termino:cola',
      'capitulo:ring',
    ]);
    expect(local.buscar({ texto: 'ring buff', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'capitulo:ring',
      'termino:cola',
    ]);
  });

  it('reconoce abreviaturas de varias iniciales, partes desde dos letras y juntas abiertas sin vacías', () => {
    const local = prepararMotor([
      nombrado('termino:arbol-rn', 'árbol rojo-negro', { alias: ['red black tree'] }),
      nombrado('termino:io', 'io fun', { alias: ['fun io', 'x 987'] }),
      nombrado('termino:dec', 'dec', { alias: ['swisstable'] }),
    ]);
    expect(local.buscar({ texto: 'rbtree', clases: [], maximo: 5 })[0]?.elemento).toBe('termino:arbol-rn');
    expect(local.buscar({ texto: 'rxtree', clases: [], maximo: 5 })).toEqual([]);
    expect(local.buscar({ texto: 'rtre', clases: [], maximo: 5 })).toEqual([]);
    expect(local.buscar({ texto: 'iofun', clases: [], maximo: 5 })[0]?.elemento).toBe('termino:io');
    expect(local.buscar({ texto: 'funio', clases: [], maximo: 5 })[0]?.elemento).toBe('termino:io');
    expect(local.buscar({ texto: 'x987', clases: [], maximo: 5 })).toEqual([]);
    expect(local.buscar({ texto: 'de c', clases: [], maximo: 5 })).toEqual([]);
    expect(local.buscar({ texto: 'swiss tab', clases: [], maximo: 5 })[0]?.elemento).toBe('termino:dec');
    expect(local.buscar({ texto: 'swiss tab ', clases: [], maximo: 5 })).toEqual([]);
  });

  it('entre dos alias con igual nivel y valor elige el de mayor cobertura, y resalta la mejor aparición', () => {
    const local = prepararMotor([
      nombrado('termino:doble', 'otra cosa', {
        alias: ['memoria en disco grande', 'memoria rápida'],
      }),
      nombrado('termino:repetida', 'memorias y memoria'),
    ]);
    expect(
      local.buscar({ texto: 'memoria', clases: [], maximo: 5 }).find((h) => h.elemento === 'termino:doble')
        ?.extracto,
    ).toEqual([
      { texto: 'memoria', coincide: true },
      { texto: ' rápida', coincide: false },
    ]);
    expect(
      local
        .buscar({ texto: 'memoria ', clases: [], maximo: 5 })
        .find((h) => h.elemento === 'termino:repetida')?.extracto,
    ).toEqual([
      { texto: 'memorias y ', coincide: false },
      { texto: 'memoria', coincide: true },
    ]);
  });

  it('exige todas las palabras exactas para nivel 3 y distingue el orden en consultas de tres palabras', () => {
    const local = prepararMotor([
      nombrado('capitulo:exacto', 'Memoria vir'),
      nombrado('termino:prefijo', 'memoria virtual'),
    ]);
    expect(local.buscar({ texto: 'memoria vir', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'capitulo:exacto',
      'termino:prefijo',
    ]);

    const orden = prepararMotor([
      nombrado('capitulo:desorden', 'Alfa gamma beta'),
      nombrado('capitulo:ordenado', 'Alfa beta gamma'),
    ]);
    expect(orden.buscar({ texto: 'alfa beta gamma', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'capitulo:ordenado',
      'capitulo:desorden',
    ]);
  });

  it('oculta coincidencias parciales cuando una palabra corta deja entrar candidatos sin ella', () => {
    const local = prepararMotor([
      nombrado('capitulo:completo', 'Semáforo binario'),
      nombrado('capitulo:parcial', 'Semáforo simple'),
    ]);
    expect(local.buscar({ texto: 'semáforo b', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'capitulo:completo',
    ]);
  });

  it('ordena coincidencias parciales por peso de campo y respeta los límites exactos de erratas y prefijos', () => {
    const local = prepararMotor([
      nombrado('recurso:por-dato', 'Otro libro', { datos: ['Semáforo'] }),
      nombrado('recurso:por-titulo', 'Semáforo antiguo'),
      nombrado('termino:memorias', 'memorias'),
      nombrado('termino:virtualizacion', 'virtualización'),
      nombrado('termino:virtual', 'virtual'),
      nombrado('capitulo:dura', 'Dura'),
      nombrado('capitulo:duracion', 'Duración'),
    ]);
    expect(
      local.buscar({ texto: 'semáforo xilófono', clases: [], maximo: 5 }).map((h) => h.elemento),
    ).toEqual(['recurso:por-titulo', 'recurso:por-dato']);
    // Exactamente 8 letras con 2 erratas, 4 letras abiertas con 1 errata, y 1 letra omitida.
    expect(local.buscar({ texto: 'mxmorixs', clases: [], maximo: 5 })[0]?.elemento).toBe('termino:memorias');
    expect(local.buscar({ texto: 'vrit', clases: [], maximo: 5 })[0]?.elemento).toBe('termino:virtual');
    expect(local.buscar({ texto: 'virtul', clases: [], maximo: 5 })[0]?.elemento).toBe('termino:virtual');
    // Prefijo más cercano al largo de la palabra gana al empatar nivel.
    expect(local.buscar({ texto: 'dur', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'capitulo:dura',
      'capitulo:duracion',
    ]);
  });

  it('distingue partidas contiguas, juntas frente a exactas, tres iniciales y orden de alias', () => {
    const local = prepararMotor([
      nombrado('termino:invertido', 'free lock'),
      nombrado('termino:separado', 'lock extra free'),
      nombrado('termino:contiguo', 'lock-free'),
      nombrado('termino:junta', 'SwissTable'),
      nombrado('termino:exacta', 'swiss table'),
      nombrado('termino:mi-junta', 'Mi SwissTable'),
      nombrado('termino:mi-table', 'Mi table'),
      nombrado('termino:sola', 'table'),
      nombrado('termino:tres', 'red black threaded tree'),
      nombrado('termino:cuatro', 'red black threaded simple tree'),
      nombrado('termino:cde', 'cde'),
      nombrado('termino:vacias-largo', 'De la cosa'),
      nombrado('termino:vacias-solo', 'De la'),
      nombrado('termino:alias-orden', 'otra', { alias: ['pila corta', 'pila en disco grande'] }),
      nombrado('termino:alias-valor', 'otra más', { alias: ['pilas', 'pila'] }),
      nombrado('termino:exacta-antes', 'memoria y memorias'),
      nombrado('capitulo:alfa', 'Mismo'),
      nombrado('capitulo:zeta', 'Mismo'),
    ]);
    expect(local.buscar({ texto: 'lockfree', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'termino:contiguo',
    ]);
    expect(local.buscar({ texto: 'swiss table', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'termino:exacta',
      'termino:junta',
      'termino:mi-junta',
    ]);
    expect(local.buscar({ texto: 'table ', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'termino:sola',
      'termino:junta',
      'termino:mi-table',
      'termino:exacta',
      'termino:mi-junta',
    ]);
    expect(local.buscar({ texto: 'rbttree', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'termino:tres',
    ]);
    expect(local.buscar({ texto: 'rbtstree', clases: [], maximo: 5 })).toEqual([]);
    expect(local.buscar({ texto: 'c de', clases: [], maximo: 5 })).toEqual([]);
    expect(local.buscar({ texto: 'de la', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'termino:vacias-solo',
      'termino:vacias-largo',
    ]);
    expect(local.buscar({ texto: 'de', clases: [], maximo: 5 })[0]?.elemento).toBe('termino:vacias-solo');
    expect(
      local
        .buscar({ texto: 'pila', clases: [], maximo: 10 })
        .find((h) => h.elemento === 'termino:alias-orden')?.extracto,
    ).toEqual([
      { texto: 'pila', coincide: true },
      { texto: ' corta', coincide: false },
    ]);
    expect(
      local
        .buscar({ texto: 'pila ', clases: [], maximo: 10 })
        .find((h) => h.elemento === 'termino:alias-valor')?.extracto,
    ).toEqual([{ texto: 'pila', coincide: true }]);
    expect(
      local
        .buscar({ texto: 'memoria ', clases: [], maximo: 10 })
        .find((h) => h.elemento === 'termino:exacta-antes')?.extracto,
    ).toEqual([
      { texto: 'memoria', coincide: true },
      { texto: ' y memorias', coincide: false },
    ]);
    expect(local.buscar({ texto: 'mismo', clases: [], maximo: 5 }).map((h) => h.elemento)).toEqual([
      'capitulo:alfa',
      'capitulo:zeta',
    ]);
  });
});

/** Cada prueba, con un libro hecho para ella: lo que gana tiene en contra el orden alfabético y el de entrada. */
describe('qué decide entre dos resultados parecidos', () => {
  const en = (libro: readonly Nombrado[], texto: string, maximo = 10): readonly Elemento[] =>
    prepararMotor(libro)
      .buscar({ texto, clases: [], maximo })
      .map(({ elemento }) => elemento);
  const hallazgoEn = (uno: Nombrado, texto: string) =>
    prepararMotor([uno]).buscar({ texto, clases: [], maximo: 1 })[0];

  it('un nombre hecho de palabras pequeñas también tiene que coincidir entero para ir delante', () => {
    const libro = [nombrado('termino:de-la', 'De la'), nombrado('capitulo:de', 'De')];
    expect(en(libro, 'de ')).toEqual(['capitulo:de', 'termino:de-la']);
  });

  it('una palabra empezada vale más cuanto menos falta por escribir, aunque sea el otro nombre', () => {
    const libro = [
      nombrado('termino:a', 'memorizaciones'),
      nombrado('termino:b', 'recuerdo', { alias: ['memoria'] }),
    ];
    expect(en(libro, 'memor')).toEqual(['termino:b', 'termino:a']);
  });

  it('una errata pesa menos que dos', () => {
    const libro = [nombrado('termino:a', 'transacción'), nombrado('termino:b', 'traducción')];
    expect(en(libro, 'tranducción ')).toEqual(['termino:b', 'termino:a']);
  });

  it('una abreviatura puede acabar en una palabra de tres letras', () => {
    expect(en([nombrado('pieza:lam-objeto#vptr', 'Virtual ptr')], 'vptr')).toEqual(['pieza:lam-objeto#vptr']);
  });

  it('las palabras pequeñas del principio no hacen falta', () => {
    const libro = [nombrado('termino:tlb', 'TLB'), nombrado('lamina:lam-tlb', 'La TLB por dentro')];
    expect(en(libro, 'la tlb')).toEqual(['termino:tlb', 'lamina:lam-tlb']);
  });

  it('las palabras pequeñas solas no bastan: «la x» no encuentra «La pila»', () => {
    expect(en([nombrado('capitulo:pila', 'La pila')], 'la x')).toEqual([]);
  });

  it('si una palabra se repite en el título se resalta la primera vez', () => {
    expect(
      hallazgoEn(nombrado('capitulo:a', 'Memoria principal y memoria secundaria'), 'memoria ')?.extracto,
    ).toEqual([
      { texto: 'Memoria', coincide: true },
      { texto: ' principal y memoria secundaria', coincide: false },
    ]);
  });

  it('dos palabras separadas van antes si en el libro también lo están', () => {
    const libro = [nombrado('termino:a', 'swisstable'), nombrado('termino:b', 'swiss table')];
    expect(en(libro, 'swiss table ')).toEqual(['termino:b', 'termino:a']);
  });

  it('dos palabras que en el libro van juntas son su nombre entero', () => {
    const libro = [
      nombrado('termino:a', 'swiss table mountain'),
      nombrado('termino:b', 'swisstable'),
      nombrado('termino:c', 'table'),
    ];
    expect(en(libro, 'swiss table ')).toEqual(['termino:b', 'termino:a']);
  });

  it('lo que tiene las palabras repartidas entre su título y sus datos deja fuera a lo que solo tiene una', () => {
    const libro = [
      nombrado('recurso:a', 'Semáforo simple'),
      nombrado('recurso:b', 'Semáforo', { datos: ['Barrera'] }),
    ];
    expect(en(libro, 'semáforo b')).toEqual(['recurso:b']);
  });

  it('el plural es el mismo nombre: el término en plural va antes que el capítulo en singular', () => {
    const libro = [nombrado('capitulo:a', 'Semáforo'), nombrado('termino:b', 'semáforos')];
    expect(en(libro, 'semáforo ')).toEqual(['termino:b', 'capitulo:a']);
  });

  it('las palabras exactas repartidas entre dos nombres valen más que las dos en plural en uno solo', () => {
    const libro = [
      nombrado('termino:a', 'barreras y semáforos de papel'),
      nombrado('termino:b', 'semáforo', { alias: ['barrera de cartón'] }),
    ];
    expect(en(libro, 'semáforo barrera ')).toEqual(['termino:b', 'termino:a']);
  });

  it('entre los nombres de una misma cosa elige primero el que la consulta cubre entero', () => {
    const uno = nombrado('termino:a', 'memorias virtuales', { alias: ['memoria virtual extensa'] });
    expect(hallazgoEn(uno, 'memoria virtual ')?.coincidencia).toBe('titulo');
  });

  it('después el que coincide mejor, aunque vaya detrás', () => {
    const uno = nombrado('termino:a', 'otra cosa', { alias: ['memoria pilas', 'memoria pila'] });
    expect(hallazgoEn(uno, 'memoria pila ')?.extracto.map(({ texto }) => texto)).toEqual([
      'memoria',
      ' ',
      'pila',
    ]);
  });

  it('un nombre que coincide peor no gana por ser más corto', () => {
    const uno = nombrado('termino:a', 'memoria virtual bastante extensa', {
      alias: ['memoria virtual extensa'],
    });
    expect(hallazgoEn(uno, 'memoria virtual ')?.coincidencia).toBe('titulo');
  });

  it('y si todo es igual, el primero que tiene', () => {
    const uno = nombrado('termino:a', 'otra cosa', { alias: ['pila corta', 'pila larga'] });
    expect(hallazgoEn(uno, 'pila ')?.extracto).toEqual([
      { texto: 'pila', coincide: true },
      { texto: ' corta', coincide: false },
    ]);
  });

  it('las palabras en el orden de la consulta van antes, también si son las primeras del título', () => {
    const libro = [nombrado('termino:a', 'memoria caché'), nombrado('termino:b', 'caché memoria')];
    expect(en(libro, 'caché memoria ')).toEqual(['termino:b', 'termino:a']);
  });

  it('un máximo negativo no devuelve nada, por muchos resultados que haya', () => {
    const libro = [nombrado('termino:a', 'pila'), nombrado('termino:b', 'pila doble')];
    expect(en(libro, 'pila', -1)).toEqual([]);
  });
});
