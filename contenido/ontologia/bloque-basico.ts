import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bloque-basico',
  nombre: 'bloque básico',
  ingles: 'basic block',
  variantes: ['bloques básicos', 'basic block', 'basic blocks'],
  necesidad:
    'Entre dos saltos, un programa se ejecuta en línea recta. Si se sabe dónde empiezan y dónde acaban esos tramos, dentro de cada uno no hay que preguntarse por dónde ha ido el programa.',
  definicion:
    'Un tramo de instrucciones en el que solo se entra por la primera y del que solo se sale por la última. La última, el terminador, dice a qué bloques se puede ir después.',
  frontera:
    'Una llamada a una función no suele cortar el bloque, aunque si la función no vuelve lo que sigue no se ejecuta. Si la llamada puede lanzar una excepción que se captura en la misma función, LLVM sí corta ahí el bloque, porque desde ella se puede ir a dos sitios.',
  falsosAmigos: [
    {
      palabra: 'bloque',
      idioma: 'es',
      aclaracion:
        'Un bloque de C o de Java es lo que va entre llaves, y decide dónde se ve un nombre. Dentro de uno puede haber muchos bloques básicos, y un bloque básico puede juntar trozos de varios.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'grafo-de-flujo-de-control',
      vinculo: 'parte-de',
      explicacion: 'Los bloques son los nodos del grafo, y las flechas salen de sus terminadores.',
    },
    {
      termino: 'salto',
      vinculo: 'presupone',
      explicacion: 'Los saltos y sus destinos deciden dónde se corta el programa.',
    },
  ],
  citas: [
    { recurso: '06-2014-cmu-15411-pfenning-06-static-single-assignment', lugar: '§2, p. L6.2' },
    { recurso: '06-2020-cornell-cs6120-lesson-02-representing-programs-bril', lugar: '«Gist»' },
  ],
});
