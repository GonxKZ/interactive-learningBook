import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'algoritmo-de-peterson',
  nombre: 'algoritmo de Peterson',
  ingles: "Peterson's algorithm",
  variantes: ['Peterson'],
  necesidad:
    'Dos hilos tienen que entrar de uno en uno y lo único que saben hacer con la memoria es leer una variable o escribirla. Con una bandera por hilo no basta, y con un turno a secas hay que alternar aunque el otro no quiera.',
  definicion:
    'Protocolo de [[exclusion-mutua|exclusión mutua]] para dos hilos. Cada uno levanta su bandera, le cede el turno al otro y espera mientras el otro tenga la bandera levantada y el turno.',
  frontera:
    'Está demostrado para una máquina en la que las lecturas y las escrituras se hacen de una en una y en el orden del programa. En un procesador con [[bufer-de-almacenamiento|búfer de almacenamiento]] falla si no se le pone una barrera.',
  falsosAmigos: [
    {
      palabra: 'Dekker',
      idioma: 'en',
      aclaracion:
        'Es el algoritmo anterior, el primero correcto. Usa las mismas tres variables y el turno solo lo cambia quien sale.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'exclusion-mutua',
      vinculo: 'presupone',
      explicacion: 'Es el problema que resuelve, para dos hilos.',
    },
    {
      termino: 'algoritmo-de-la-panaderia',
      vinculo: 'alternativa-a',
      explicacion: 'Resuelve lo mismo para tantos hilos como se quiera, con dos variables por hilo.',
    },
    {
      termino: 'barrera-de-memoria',
      vinculo: 'presupone',
      explicacion: 'En un procesador de hoy la necesita entre ceder el turno y mirar la otra bandera.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-28-threads-locks', lugar: 'p. 7' },
    { recurso: 'mit-6172-2018-lec17', lugar: 'diapositivas 10 a 18' },
  ],
});
