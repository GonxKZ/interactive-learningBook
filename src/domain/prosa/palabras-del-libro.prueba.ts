import { describe, expect, it } from 'vitest';
import type { BloqueDePrueba } from './_pruebas/documentos.ts';
import { dato, elemento, rotulo } from './_pruebas/documentos.ts';
import { fragmentosDe, hallazgosDe } from './_pruebas/revision.ts';
import { unaPalabraParaDosCosas } from './palabras-del-libro.ts';

const regla = unaPalabraParaDosCosas;
const fragmentosYMensajes = (...bloques: readonly (string | BloqueDePrueba)[]): string[][] =>
  hallazgosDe(regla, ...bloques).map(({ fragmento, mensaje }) => [fragmento.replace(/\s+/gu, ' '), mensaje]);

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
        'Al fondo hay un montón de páginas que pide memoria al sistema.',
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
  });

  it('con mmap se reservan direcciones, dicho con su complemento', () => {
    expect(fragmentosYMensajes('Con PROT_NONE, mmap reserva un gigabyte.')).toEqual([
      ['reserva', 'Lo que hace mmap sin memoria detrás es reservar direcciones: dilo con su complemento.'],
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
    ]) {
      expect(fragmentosDe(regla, texto), texto).toEqual([]);
    }
  });

  it('un marco que no es de memoria no necesita complemento, y no cuenta como el primero', () => {
    expect(
      fragmentosDe(
        regla,
        'Dentro del marco del proyecto, es un marco teórico.',
        'Es un marco de trabajo para pruebas.',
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
    expect(fragmentosDe(regla, elemento('C. El estado lo crea quien llama.'), 'Usa C++ o C#.')).toEqual([]);
    expect(fragmentosDe(regla, 'Está escrito en C.', 'La versión C ocupa más.', 'Es un programa C.')).toEqual(
      [],
    );
    expect(fragmentosDe(regla, dato('Está escrito en C.'), rotulo('Opción C'))).toEqual([]);
  });
});
