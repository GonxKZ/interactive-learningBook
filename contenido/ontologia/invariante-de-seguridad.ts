import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'invariante-de-seguridad',
  nombre: 'invariante de seguridad',
  ingles: 'safety invariant',
  variantes: ['invariantes de seguridad'],
  necesidad:
    'Una función sin `unsafe` que recibe un `Vec` se fía de que su longitud es la buena. Alguien tiene que garantizárselo.',
  definicion:
    'Lo que puede dar por hecho de un tipo cualquier función sin `unsafe`. Quien escribe código `unsafe` puede romperlo mientras trabaja, y tiene que haberlo repuesto cuando el valor vuelva a estar al alcance de los demás.',
  frontera:
    'El compilador no lo conoce ni lo comprueba. Está en la cabeza de quien escribió el tipo y, con suerte, en su documentación.',
  falsosAmigos: [
    {
      palabra: 'safety',
      idioma: 'en',
      aclaracion:
        'Es la seguridad de no tocar memoria indebida. Nada que ver con contraseñas ni ataques, que en inglés es «security».',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay una parte del programa que pueda fiarse sin mirar.' },
    cpp: { como: 'Lo más parecido es el invariante de una clase.' },
    java: { como: 'El invariante de una clase, aunque romperlo no corrompe la memoria.' },
    python: { como: 'Como en Java.' },
    rust: { como: 'Se protege con campos privados y se explica junto a cada `unsafe`.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'invariante-de-clase',
      vinculo: 'es-un',
      explicacion: 'Es el de un tipo cuyo descuido corrompe la memoria.',
    },
    {
      termino: 'invariante-de-validez',
      vinculo: 'se-distingue-de',
      explicacion: 'El de validez no admite descansos.',
    },
  ],
  citas: [
    {
      recurso: '10-2018-jung-two-kinds-of-invariants',
      lugar: '«Safety Invariants» y «Custom Safety Invariants»',
    },
  ],
});
