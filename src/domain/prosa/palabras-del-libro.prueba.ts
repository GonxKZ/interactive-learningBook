import { describe, expect, it } from 'vitest';
import type { BloqueDePrueba } from './_pruebas/documentos.ts';
import { dato, elemento, rotulo } from './_pruebas/documentos.ts';
import { fragmentosDe, hallazgosDe } from './_pruebas/revision.ts';
import { unaPalabraParaDosCosas } from './palabras-del-libro.ts';

const regla = unaPalabraParaDosCosas;
const fragmentosYMensajes = (...bloques: readonly (string | BloqueDePrueba)[]): string[][] =>
  hallazgosDe(regla, ...bloques).map(({ fragmento, mensaje }) => [fragmento.replace(/\s+/gu, ' '), mensaje]);

/** Cada texto, él solo, hace saltar la regla una vez y en ese fragmento. */
function detecta(casos: readonly (readonly [texto: string, fragmento: string])[]): void {
  for (const [texto, fragmento] of casos) expect(fragmentosDe(regla, texto), texto).toEqual([fragmento]);
}
function calla(textos: readonly string[]): void {
  for (const texto of textos) expect(fragmentosDe(regla, texto), texto).toEqual([]);
}

describe('las palabras que tienen un solo sentido', () => {
  it('devolver, con cualquiera de sus formas y de los sitios adonde va la memoria', () => {
    detecta([
      ['Hay que devolver memoria al sistema.', 'devolver memoria al sistema'],
      ['Devuelve toda la memoria a la lista.', 'Devuelve toda la memoria a la lista'],
      ['Devolvió su memoria al núcleo.', 'Devolvió su memoria al núcleo'],
      ['Queda devuelta la memoria al montón.', 'devuelta la memoria al montón'],
      ['Está devuelto esa memoria al asignador.', 'devuelto esa memoria al asignador'],
    ]);
  });

  it('pedir y devolver solo cuenta si el párrafo habla de memoria', () => {
    for (const memoria of [
      'memoria',
      'malloc',
      'calloc',
      'realloc',
      'free',
      'montón',
      'un bloque',
      'dos trozos',
    ]) {
      detecta([[`Pide y devuelve. Es cosa de ${memoria}.`, 'Pide y devuelve']]);
    }
    calla(['Pide y devuelve. Es cosa de números.', 'Pide uno, dos, tres, cuatro y devuelve memoria.']);
  });

  it('montón, si lo que se cuenta no es memoria o si es la estructura de datos', () => {
    const cosas =
      'años casos código cosas datos detalles ejemplos errores gente líneas llamadas maneras nombres opciones problemas reglas rutinas sitios tiempo trabajo veces';
    detecta(cosas.split(' ').map((cosa) => [`Hay un montón de ${cosa}.`, `un montón de ${cosa}`]));
    detecta(
      ['binario', 'binomial', 'de Fibonacci', 'mínimo', 'de mínimos', 'máximo', 'de máximos'].map((clase) => [
        `Usa un montón ${clase} aquí.`,
        `montón ${clase}`,
      ]),
    );
    detecta([
      ['Los montones binomiales se juntan.', 'montones binomiales'],
      ['Está en la zona del montículo.', 'zona del montículo'],
      ['Está en la región del montículo.', 'región del montículo'],
      ['Es un montículo de memoria.', 'montículo de memoria'],
    ]);
  });

  it('reservar memoria, un bloque o un trozo', () => {
    detecta([
      ['Reservar más memoria no ayuda.', 'Reservar más memoria'],
      ['Reservó toda la memoria.', 'Reservó toda la memoria'],
      ['Reserva dos veces: reserva los bloques dinámicos.', 'reserva los bloques dinámicos'],
      ['Reservando un trozo de memoria.', 'Reservando un trozo de memoria'],
    ]);
    calla(['Reserva un bloque de direcciones.', 'Reserva un trozo.']);
  });

  it('enlace, cuando es el trabajo del enlazador', () => {
    detecta([
      ...['fase', 'etapa', 'paso', 'tiempo', 'momento', 'proceso', 'error', 'errores', 'orden'].map(
        (nombre): [string, string] => [`Es ${nombre} de enlace.`, `${nombre} de enlace`],
      ),
      ...['hasta el', 'durante el', 'tras el', 'antes del', 'después del'].map((cuando): [string, string] => [
        `Ocurre ${cuando} enlace.`,
        `${cuando} enlace`,
      ]),
      ...['estático', 'dinámico', 'perezoso', 'incremental'].map((clase): [string, string] => [
        `Hace un enlace ${clase}.`,
        `enlace ${clase}`,
      ]),
    ]);
    calla([
      'Va antes del enlace interno.',
      'Va después del enlace de módulo.',
      'Una biblioteca de enlace dinámico.',
      'El enlace de control es el enlace dinámico del marco de llamada.',
    ]);
  });
});

describe('una palabra para dos cosas', () => {
  it('es un aviso', () => {
    expect(hallazgosDe(regla, 'Pide y devuelve memoria.').map(({ gravedad }) => gravedad)).toEqual(['aviso']);
  });

  it('devolver es lo que hace return, no soltar memoria', () => {
    const mensaje = 'Devolver es lo que hace return. La memoria que se suelta se libera.';
    expect(
      fragmentosYMensajes(
        'Lo explica Pedir y devolver memoria.',
        'La memoria no tiene esa suerte. Pides A, pides B y devuelves A.',
        'Al final devuelve la memoria al sistema.',
      ),
    ).toEqual([
      ['Pedir y devolver', mensaje],
      ['pides B y devuelves', mensaje],
      ['devuelve la memoria al sistema', mensaje],
    ]);
    expect(
      fragmentosDe(
        regla,
        'La función devuelve un puntero.',
        'malloc devuelve memoria sin inicializar.',
        'Pide y libera.',
        'La función pide un número y devuelve su cuadrado.',
      ),
    ).toEqual([]);
  });

  it('el montón es la zona de la memoria dinámica y el montículo, la estructura de datos', () => {
    expect(
      fragmentosYMensajes(
        'Lo llama un montón de veces.',
        'Hay montones de errores así.',
        'Usa un montón binario para la cola.',
        'Vive en la memoria del montículo.',
      ),
    ).toEqual([
      ['un montón de veces', 'Montón es la zona de la memoria dinámica. Para lo demás, di muchos o varios.'],
      ['montones de errores', 'Montón es la zona de la memoria dinámica. Para lo demás, di muchos o varios.'],
      [
        'montón binario',
        'La estructura de datos es el montículo. El montón es la zona de la memoria dinámica.',
      ],
      [
        'memoria del montículo',
        'La zona de la memoria dinámica es el montón. El montículo es la estructura de datos.',
      ],
    ]);
    expect(
      fragmentosDe(
        regla,
        'La pide en el montón.',
        'Saca el mínimo del montículo.',
        'Hoard tiene un montón por procesador y uno global.',
        'La JVM elige un montón de entre 1/64 y 1/4 de la memoria.',
        'Simula un montón de 100 bytes.',
        'Empieza con un montón de unos 132 KiB y pasa a un montón de más de 64 MiB o de menos de una página.',
        'Cada hilo tiene un montón de dieciséis páginas.',
        'Al fondo hay un montón de páginas que pide memoria al sistema.',
        'Cada hilo tiene un montón de dos niveles, un montón de tres listas o un montón de seis.',
        'Es un montón de bloques, un montón de trozos, un montón de objetos o un montón de nodos.',
        'Usa el montón de glibc.',
      ),
    ).toEqual([]);
  });

  it('asignación lleva complemento si habla de memoria, y lo que hace malloc es pedir memoria', () => {
    expect(
      fragmentosYMensajes(
        'Cada asignación recorre la lista del asignador.',
        'Con `malloc`, las asignaciones y los `free` se cruzan.',
        'Reserva memoria con malloc.',
        'Reserva un bloque dinámico.',
      ),
    ).toEqual([
      [
        'asignación',
        'Aquí asignación no dice si es dar valor o pedir memoria. Si es lo segundo, di asignación de memoria.',
      ],
      [
        'asignaciones',
        'Aquí asignación no dice si es dar valor o pedir memoria. Si es lo segundo, di asignación de memoria.',
      ],
      [
        'Reserva memoria',
        'Lo que hace malloc es pedir memoria. Se reserva el sitio de un objeto o se reservan direcciones.',
      ],
      [
        'Reserva un bloque dinámico',
        'Lo que hace malloc es pedir memoria. Se reserva el sitio de un objeto o se reservan direcciones.',
      ],
    ]);
    expect(
      fragmentosDe(
        regla,
        'La asignación de memoria es lenta.',
        'Las asignaciones dinámicas cuestan.',
        'Reserva sitio para tres enteros.',
        'mmap reserva direcciones sin memoria detrás.',
        'Con un axioma para la asignación y tres reglas basta.',
        'Un lvalue puede ir a la izquierda de una asignación.',
        'Una palabra va de la memoria a la CPU cada vez, y la asignación lo reproduce.',
      ),
    ).toEqual([]);
  });

  it('la asignación del signo igual conserva su nombre aunque la frase hable de memoria', () => {
    expect(
      fragmentosDe(
        regla,
        'El operador de asignación libera la memoria vieja antes de copiar.',
        'El constructor de copia pide otro trozo de memoria y la asignación lo aprovecha.',
        'Con `=`, la asignación pide memoria si no cabe.',
        'La asignación por movimiento se queda con la memoria del otro.',
        'La asignación compuesta no pide memoria.',
      ),
    ).toEqual([]);
    for (const pista of [
      'el operador',
      'los operadores',
      'una sentencia',
      'los constructores',
      'las copias',
      'el movimiento',
      'las compuestas',
      'una expresión',
      'las expresiones',
      'la variable',
      'un lvalue',
    ]) {
      calla([`Entre malloc y ${pista}, la asignación gana.`]);
    }
    calla(['Con `p = malloc(4)`, la asignación guarda la dirección.']);
  });

  it('mira cada frase por separado', () => {
    detecta([
      ['Otra cosa va delante. Cada asignación recorre la lista del asignador.', 'asignación'],
      ['Usa el montón. Cada asignación llama a free.', 'asignación'],
      ['Copia la variable. Cada asignación usa calloc y realloc.', 'asignación'],
    ]);
    calla([
      'Usa malloc y free. La asignación viene luego.',
      'Llama a mmap. Reserva una mesa.',
      'La asignación estática y la asignación automática no usan el montón.',
    ]);
  });

  it('con mmap se reservan direcciones, dicho con su complemento', () => {
    expect(fragmentosYMensajes('Con PROT_NONE, mmap reserva un gigabyte.')).toEqual([
      ['reserva', 'Lo que hace mmap sin memoria detrás es reservar direcciones: dilo con su complemento.'],
    ]);
    detecta([
      ['Con mmap reservamos un gigabyte.', 'reservamos'],
      ['Con MAP_NORESERVE lo reservado no cuenta.', 'reservado'],
    ]);
    calla([
      'mmap reserva un gigabyte de direcciones.',
      'mmap reserva el espacio de direcciones.',
      'mmap reserva sitio.',
      'La función reserva un gigabyte.',
    ]);
  });

  it('bloque es lo que va entre llaves: si en el mismo texto es también memoria, avisa de esa', () => {
    const mensaje =
      'En este texto bloque ya es lo que va entre llaves. A la memoria que da malloc llámala trozo de memoria.';
    expect(
      fragmentosYMensajes(
        'Al cerrar la llave, el bloque interior termina.',
        'Queda un bloque de memoria que nadie recuerda.',
        'Los bloques libres se juntan.',
      ),
    ).toEqual([
      ['bloque de memoria', mensaje],
      ['bloques libres', mensaje],
    ]);
    for (const llaves of [
      'un bloque de código',
      'los bloques interiores',
      'el bloque exterior',
      'dos bloques anidados',
      'un bloque corriente',
      'el bloque de la función',
      'el bloque del if',
      'el bloque del for',
      'el bloque del while',
      'el bloque del do',
      'el bloque del switch',
      'el bloque del bucle',
      'el ámbito de bloque',
      'el bloque que abre `begin`',
      'cada bloque entre llaves',
    ]) {
      expect(fragmentosDe(regla, `Mira ${llaves}.`, 'Queda un bloque dinámico.'), llaves).toEqual([
        'bloque dinámico',
      ]);
    }
    for (const memoria of ['libre', 'ocupado', 'liberado', 'de memoria']) {
      expect(fragmentosDe(regla, 'Es un bloque de código.', `Queda un bloque ${memoria}.`)).toEqual([
        `bloque ${memoria}`,
      ]);
    }
    calla(['Cierra la llave. Luego, el bloque libre se junta.']);
    expect(
      fragmentosDe(
        regla,
        dato('Al cerrar la llave, el bloque acaba.'),
        dato('Los bloques libres se juntan.'),
      ),
    ).toEqual([]);
    expect(
      fragmentosDe(regla, 'Queda un bloque de memoria que nadie recuerda.', 'Los bloques libres se juntan.'),
    ).toEqual([]);
  });

  it('lo que hace el enlazador es enlazar: enlace es la propiedad de un nombre', () => {
    const mensaje =
      'Lo que hace el enlazador se dice enlazar, y su trabajo, el enlazado. Enlace es la propiedad de un nombre.';
    expect(
      fragmentosYMensajes(
        'Retrasa la compilación hasta el enlace.',
        'Falla en tiempo de enlace.',
        'El enlace dinámico ocurre al cargar.',
      ),
    ).toEqual([
      ['hasta el enlace', mensaje],
      ['tiempo de enlace', mensaje],
      ['enlace dinámico', mensaje],
    ]);
    expect(
      fragmentosDe(
        regla,
        'El enlace de un nombre.',
        'Tiene enlace externo.',
        'Lo deja hasta el enlace externo.',
        'Windows las llama bibliotecas de enlace dinámico.',
        'El enlace de acceso, que muchos textos llaman enlace estático, lleva al bloque de fuera.',
      ),
    ).toEqual([]);
  });

  it('el núcleo del sistema operativo se nombra entero la primera vez', () => {
    expect(fragmentosYMensajes('Pasa a modo núcleo.', 'Lo hace el espacio del núcleo.')).toEqual([
      [
        'modo núcleo',
        'La primera vez, di núcleo del sistema operativo: núcleo, a secas, es el del procesador.',
      ],
    ]);
    expect(
      fragmentosDe(
        regla,
        'El núcleo del sistema operativo decide.',
        'Pasa a modo núcleo.',
        'Cada núcleo tiene su caché.',
      ),
    ).toEqual([]);
    expect(
      fragmentosDe(
        regla,
        'El código del núcleo del sistema operativo no usa esa zona.',
        'Pasa a modo núcleo.',
      ),
    ).toEqual([]);
    expect(fragmentosDe(regla, dato('Pasa a modo núcleo.'))).toEqual([]);
    detecta(
      [
        'modo de núcleo',
        'espacio del núcleo',
        'memoria del núcleo',
        'pila del núcleo',
        'hilos del núcleo',
        'módulo del núcleo',
        'llamadas al núcleo',
        'código de núcleo',
      ].map((nombre) => [`Mira: ${nombre}.`, nombre]),
    );
    for (const entero of ['de un sistema operativo', 'de Linux', 'de Windows', 'de FreeBSD', 'de Unix']) {
      calla([`El núcleo ${entero} manda. Pasa a modo núcleo.`]);
    }
    expect(fragmentosDe(regla, 'Pasa a modo núcleo.', 'El núcleo del sistema operativo decide.')).toEqual([
      'modo núcleo',
    ]);
    expect(fragmentosDe(regla, 'Pasa a modo núcleo y el núcleo del sistema operativo decide.')).toEqual([
      'modo núcleo',
    ]);
  });

  it('da los avisos en el orden en que se leen', () => {
    expect(
      fragmentosDe(
        regla,
        'Con PROT_NONE, mmap reserva un gigabyte en un montón de sitios.',
        'Lo llama un montón de veces.',
      ),
    ).toEqual(['reserva', 'un montón de sitios', 'un montón de veces']);
  });

  it('marco y segmentación llevan su complemento la primera vez', () => {
    expect(
      fragmentosYMensajes(
        'Lo guarda en el marco de `retirar`.',
        'Cada marco de llamada ocupa algo.',
        'La segmentación divide la memoria.',
      ),
    ).toEqual([
      ['marco', 'La primera vez, di marco de llamada o marco de página.'],
      ['segmentación', 'La primera vez, di segmentación del cauce o segmentación de memoria.'],
    ]);
    expect(
      fragmentosDe(
        regla,
        'Cada marco de llamada ocupa algo.',
        'El marco guarda la vuelta.',
        'En el marco de la norma, vale.',
        'La segmentación de memoria divide el espacio.',
      ),
    ).toEqual([]);
    expect(
      fragmentosDe(regla, dato('Cada llamada tiene su marco.'), dato('Lleva a la segmentación.')),
    ).toEqual([]);
  });

  it('el complemento de marco y de segmentación puede ir dicho de otra manera', () => {
    for (const texto of [
      'El marco de una llamada guarda la vuelta.',
      'El marco de su llamada guarda la vuelta.',
      'Cada marco de pila ocupa algo.',
      'En qué marco físico está cada página.',
      'Acaba en un fallo de segmentación.',
      'Sale una violación de segmentación.',
      'La paginación y la segmentación reparten la memoria.',
      'La segmentación divide el cauce en etapas.',
      'La memoria física se divide en trozos iguales, los *marcos*, y cada uno guarda una página.',
      'A eso lo llamamos **segmentación**.',
      'La paginación reparte cada marco.',
      'El marco nativo de la máquina virtual.',
      'La segmentación de un ELF.',
      'La segmentación de ELF.',
      'La segmentación del cauce.',
      'Da errores de segmentación.',
    ]) {
      expect(fragmentosDe(regla, texto), texto).toEqual([]);
    }
  });

  it('lo que se dice en otra frase o en otra cursiva no presenta la palabra', () => {
    detecta([
      ['La paginación es otra cosa. La segmentación reparte.', 'segmentación'],
      ['La segmentación reparte. La paginación es otra cosa.', 'segmentación'],
      ['La *pila* crece y el marco se queda.', 'marco'],
      ['El marco se queda y la *pila* crece.', 'marco'],
    ]);
  });

  it('una palabra que abre su ficha no necesita complemento', () => {
    calla([
      'La memoria se reparte en [[marco-de-pagina|marcos]].',
      'Cada llamada tiene su [[marco-de-llamada|marco]].',
      'El programa entra en [[modo-nucleo|modo núcleo]].',
    ]);
    // Solo cuenta si la palabra va dentro.
    expect(fragmentosDe(regla, 'El marco se guarda en la [[pila|pila]].')).toEqual(['marco']);
    expect(fragmentosDe(regla, 'La [[pila|pila]] del modo núcleo es corta.')).toEqual(['modo núcleo']);
  });

  it('un marco que no es de memoria no necesita complemento, y no cuenta como el primero', () => {
    expect(
      fragmentosDe(
        regla,
        'Dentro del marco del proyecto, es un marco teórico.',
        'Son marcos conceptuales, un marco ideológico, uno legal y un marco general.',
        'Es un marco de trabajo para pruebas y un marco de referencia.',
        'Se guarda en el marco.',
        'Y sale del marco.',
      ),
    ).toEqual(['marco']);
  });

  it('una letra no nombra a la vez un lenguaje y una opción', () => {
    expect(
      fragmentosYMensajes(
        'La norma de C lo permite.',
        elemento('A. El estado es estático.'),
        elemento('C. El estado lo crea quien llama.'),
        rotulo('Opción C'),
      ),
    ).toEqual([
      ['C', 'Aquí C nombra una opción y también el lenguaje. Ponle otro nombre a la opción.'],
      ['C', 'Aquí C nombra una opción y también el lenguaje. Ponle otro nombre a la opción.'],
    ]);
    for (const nombre of ['diseño', 'opción', 'caso', 'variante', 'apartado', 'respuesta']) {
      detecta([[`En lenguaje C, mira ${nombre} C.`, 'C']]);
    }
    expect(fragmentosDe(regla, 'Está en C.', 'C) El estado lo crea quien llama.', 'La opción C++.')).toEqual([
      'C',
    ]);
    calla(['Está escrito en C. La C es una letra.', 'La opción C gana.']);
    const completos = 'este esta ese esa aquel aquella cada cualquier todo toda algún ningún';
    calla(completos.split(' ').map((cual) => `Se hace en C. Para ${cual} caso C tiene remedio.`));
    expect(fragmentosDe(regla, elemento('C. El estado lo crea quien llama.'), 'Usa C++ o C#.')).toEqual([]);
    expect(fragmentosDe(regla, elemento('C. El estado lo crea quien llama.'), 'Escrito en C++.')).toEqual([]);
    expect(fragmentosDe(regla, 'Está escrito en C.', 'La versión C ocupa más.', 'Es un programa C.')).toEqual(
      [],
    );
    expect(fragmentosDe(regla, dato('Está escrito en C.'), rotulo('Opción C'))).toEqual([]);
  });
});
