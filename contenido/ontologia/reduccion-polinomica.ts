import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reduccion-polinomica',
  nombre: 'reducción polinómica',
  ingles: 'polynomial-time reduction',
  variantes: ['reducciones polinómicas'],
  necesidad:
    'Para saber que un problema nuevo es tan difícil como uno famoso hay que poder comparar problemas que no se parecen en nada.',
  definicion:
    'Un par de programas que acaban en tiempo polinómico. El primero convierte los datos de un problema en los de otro, y el segundo convierte la solución del otro en la del primero.',
  frontera:
    'La dificultad va en el sentido de la conversión. Convertir tu problema en uno difícil no demuestra nada, y convertir uno difícil en el tuyo sí.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reduccion',
      vinculo: 'es-un',
      explicacion: 'Es una reducción a la que además se le exige que cueste poco.',
    },
  ],
  citas: [{ recurso: 'dpv-2006-ch08', lugar: '«Reductions, again», pp. 13-14' }],
});
