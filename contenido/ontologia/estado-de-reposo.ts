import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'estado-de-reposo',
  nombre: 'estado de reposo',
  ingles: 'quiescent state',
  variantes: ['estados de reposo', 'estado quiescente', 'quiescent state', 'quiescent states'],
  necesidad:
    'Para saber si un hilo puede tener entre manos algo que ya se ha retirado, basta con que diga de vez en cuando que no tiene nada.',
  definicion:
    'Momento en el que un [[hilo|hilo]] no está en medio de ninguna lectura de lo que se comparte, así que no guarda ninguna dirección de ahí.',
  frontera:
    'Cuenta haber pasado por él, aunque el hilo se ponga a leer otra vez enseguida. Lo que encuentre entonces no puede ser algo que se hubiera quitado antes.',
  falsosAmigos: [
    {
      palabra: 'reposo',
      idioma: 'es',
      aclaracion:
        'Un hilo en estado de reposo puede estar trabajando a todo lo que da, en lo suyo. Y uno que se ha dormido en mitad de una lectura no está en ese estado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'periodo-de-gracia',
      vinculo: 'parte-de',
      explicacion: 'El periodo acaba cuando han pasado por uno todos los hilos.',
    },
  ],
  citas: [
    { recurso: 'desnoyers-mckenney-2012-urcu', lugar: '§II-A, p. 2' },
    { recurso: '09-2026-cpython-qsbr', lugar: '«Introduction»' },
  ],
});
