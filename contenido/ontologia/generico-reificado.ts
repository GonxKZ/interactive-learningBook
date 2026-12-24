import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'generico-reificado',
  nombre: 'genérico reificado',
  ingles: 'reified generic',
  variantes: ['genéricos reificados', 'reificado'],
  necesidad:
    'Un objeto genérico llega a un programa en marcha, y hace falta saber de qué es. Si el tipo se ha quitado al compilar, ya no se puede preguntar.',
  definicion:
    'Un genérico cuyos tipos siguen ahí al ejecutar. Cada objeto sabe con qué tipo se creó, y el código puede usarlo.',
  frontera:
    'Saber el tipo no obliga a hacer una copia del código para cada uno. En .NET, todas las clases comparten la misma, y el tipo se mira en una tabla.',
  falsosAmigos: [
    {
      palabra: 'reified',
      idioma: 'en',
      aclaracion: 'De *res*, cosa en latín. No tiene que ver con que sea real o de verdad.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No tiene tipos con parámetros.' },
    cpp: {
      como: 'Cada juego de argumentos es otra clase, así que `typeid` las distingue. No se pueden crear nuevas al ejecutar.',
    },
    java: { noExiste: 'Se borran. Quien necesita el tipo pasa un `Class<T>` aparte.' },
    python: {
      como: 'El objeto se queda con una nota de lo que se escribió entre corchetes, y nada la comprueba.',
    },
    rust: { como: 'Cada tipo tiene su copia y su `TypeId`. No se pueden crear nuevos al ejecutar.' },
    cuda: { noExiste: 'En un kernel no se puede preguntar el tipo de nada.' },
  },
  vecinos: [
    {
      termino: 'borrado-de-genericos',
      vinculo: 'alternativa-a',
      explicacion: 'Aquel quita los tipos al compilar, y este los deja.',
    },
    {
      termino: 'monomorfizacion',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquella dice cuántas copias se hacen. Este, si el tipo se puede preguntar.',
    },
  ],
  citas: [{ recurso: '08-paper-2001-kennedy-syme-clr-generics', lugar: '§2.2, pág. 3' }],
});
