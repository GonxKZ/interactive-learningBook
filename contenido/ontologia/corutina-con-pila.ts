import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'corutina-con-pila',
  nombre: 'corutina con pila',
  ingles: 'stackful coroutine',
  variantes: ['corutinas con pila', 'stackful', 'stackful coroutine', 'stackful coroutines'],
  necesidad:
    'Una corutina llama a una función, esa a otra, y la última es la que descubre que hay que esperar. Las tres tienen que quedarse como están.',
  definicion:
    'Corutina que tiene su propia pila y puede pararse desde cualquier función a la que haya llamado.',
  frontera:
    'Las funciones de en medio no tienen que saber nada. A cambio hay que reservarle una pila en la que quepa lo más hondo que vaya a llamar, salvo en los sistemas que pueden mover los marcos.',
  falsosAmigos: [
    {
      palabra: 'fibra',
      idioma: 'es',
      aclaracion:
        'Muchos textos usan las dos palabras para lo mismo. Otros llaman fibra a la corutina con pila que además tiene un planificador que decide cuándo sigue.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'corutina-sin-pila',
      vinculo: 'alternativa-a',
      explicacion: 'Guarda menos y solo se para en su propio cuerpo.',
    },
    { termino: 'pila', vinculo: 'se-implementa-con', explicacion: 'Una para cada corutina.' },
  ],
  citas: [
    { recurso: '09-2004-moura-ierusalimschy-revisiting-coroutines-mcc15-04', lugar: '§2.3, p. 5' },
    { recurso: '09-2014-wg21-n4134-nishanov-resumable-functions-v2', lugar: 'p. 3' },
  ],
});
