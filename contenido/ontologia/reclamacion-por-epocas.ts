import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reclamacion-por-epocas',
  nombre: 'recuperación por épocas',
  ingles: 'epoch-based reclamation',
  variantes: ['reclamación por épocas', 'epoch-based reclamation'],
  necesidad:
    'Anunciar cada nodo de una lista de mil cuesta mil esperas. Hace falta una manera de decir una sola vez «estoy dentro» y que valga para todo lo que se encuentre.',
  definicion:
    'Manera de saber cuándo se puede liberar un [[objeto-retirado|objeto retirado]] con un número que ven todos los hilos, la época. Quien entra a leer apunta la que ve. La época avanza si todos los que están dentro han visto la de ahora, y lo que se retiró en una se libera cuando han pasado las dos siguientes.',
  frontera:
    'Un hilo parado en mitad de una lectura no deja que la época avance dos veces, y hasta que despierte no se libera nada de lo que retire nadie.',
  falsosAmigos: [
    {
      palabra: 'epoch',
      idioma: 'en',
      aclaracion:
        'En Unix es el 1 de enero de 1970, desde el que se cuentan los segundos. Aquí es un contador que sube de uno en uno, y da igual lo que dure.',
    },
  ],
  lenguajes: {
    c: {
      como: 'A mano, con un contador, un sitio por hilo y tres listas en cada uno. Así la escribió Keir Fraser en su tesis.',
    },
    cpp: {
      como: 'La norma no la trae con ese nombre. El RCU de C++26 promete lo mismo a quien lee, y cada biblioteca elige cómo saber que han salido todos.',
    },
    java: {
      noExiste: 'No hace falta, porque el recolector mira las variables de todos los hilos antes de liberar.',
    },
    python: {
      como: 'Sin el cerrojo global, CPython tiene algo parecido para la memoria que no lleva contador. Hay un número que avanza, y cada hilo apunta el que ve al pasar por un estado de reposo.',
    },
    rust: { noExiste: 'La biblioteca estándar no la trae.' },
    cuda: { noExiste: 'Las bibliotecas de CUDA 13.4 no la traen.' },
  },
  vecinos: [
    {
      termino: 'puntero-de-peligro',
      vinculo: 'alternativa-a',
      explicacion: 'Dice qué se está mirando. La época solo dice cuándo se ha entrado.',
    },
    {
      termino: 'periodo-de-gracia',
      vinculo: 'presupone',
      explicacion: 'Dos cambios de época seguidos aseguran que ha pasado uno.',
    },
  ],
  citas: [
    { recurso: 'fraser-2004-epoch', lugar: '§5.2.3, pp. 79 a 81' },
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§32.11.2.1, párr. 5' },
    { recurso: '09-2026-cpython-qsbr', lugar: '«Core Implementation»' },
  ],
});
