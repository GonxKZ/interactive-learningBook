import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'generador',
  nombre: 'generador',
  ingles: 'generator',
  variantes: ['generadores', 'generator', 'generators', 'función generadora'],
  necesidad:
    'Una función va dando valores uno a uno y entre dos de ellos tiene que acordarse de por dónde iba. Con un iterador corriente hay que guardarlo a mano en los campos de un objeto.',
  definicion:
    'Función que puede entregar un valor y quedarse parada, con sus variables como estaban, hasta que le pidan el siguiente.',
  frontera:
    'Se recorre una vez. Lo que ya ha dado no lo guarda nadie, así que para volver a empezar hay que crear otro. Y solo se puede parar en su propio código, no dentro de una función a la que haya llamado.',
  falsosAmigos: [
    {
      palabra: 'generador de números aleatorios',
      idioma: 'es',
      aclaracion: 'Da números uno a uno, y casi nunca está hecho con una función que se para.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'evaluacion-perezosa',
      vinculo: 'se-distingue-de',
      explicacion: 'También espera a que le pidan, y no recuerda lo que ha dado.',
    },
    {
      termino: 'marco-de-llamada',
      vinculo: 'se-implementa-con',
      explicacion: 'El suyo no está en la pila, y por eso puede esperar.',
    },
  ],
  citas: [
    { recurso: '09-2001-pep-0255-simple-generators', lugar: '«Motivation»' },
    { recurso: '09-2026-cpython-generators', lugar: '«Generators»' },
  ],
});
