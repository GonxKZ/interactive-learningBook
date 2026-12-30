import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'perfil-por-muestreo',
  nombre: 'perfil por muestreo',
  ingles: 'sampling profile',
  variantes: ['perfil', 'perfiles', 'perfilador', 'perfiladores'],
  necesidad:
    'Medir un programa entero dice que tarda demasiado, y no dice en qué función. Poner un cronómetro en cada una cuesta trabajo y cambia lo que se mide.',
  definicion:
    'Un reparto del tiempo de un programa entre sus funciones, que se saca interrumpiéndolo a ratos iguales y apuntando cada vez por dónde iba. La función que sale en 60 de cada 100 apuntes se lleva alrededor del 60 % del tiempo.',
  frontera:
    'No dice cuántas veces se ha llamado a cada función ni en qué orden, y una que dure menos que el rato entre dos interrupciones puede no salir. Tampoco dice qué pasaría al acelerarla.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'perfil-causal',
      vinculo: 'se-distingue-de',
      explicacion:
        'Este reparte el tiempo que se ha gastado. El causal estima cuánto bajaría el total al acelerar cada parte.',
    },
    {
      termino: 'marco-de-llamada',
      vinculo: 'presupone',
      explicacion: 'Para saber quién llamó a la función interrumpida hay que poder recorrer la pila.',
    },
  ],
  citas: [
    { recurso: 'slotin-2022-alg13-profiling', lugar: '«Statistical profiling»' },
    { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§5.4, pp. 110 a 112' },
  ],
});
