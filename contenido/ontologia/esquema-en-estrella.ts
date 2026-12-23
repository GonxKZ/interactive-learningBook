import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'esquema-en-estrella',
  nombre: 'esquema en estrella',
  ingles: 'star schema',
  variantes: ['tabla de hechos', 'tabla de dimensiones', 'star schema'],
  necesidad:
    'Las preguntas sobre lo que ha pasado cruzan millones de sucesos con unas pocas descripciones que se repiten.',
  definicion:
    'Manera de ordenar los datos para analizarlos. En el centro hay una tabla con una fila por suceso, y alrededor, otras más pequeñas que explican sus columnas, a un solo salto.',
  frontera:
    'En las tablas de alrededor se repite información para ahorrar uniones. Si se parten para no repetirla, es un esquema en copo de nieve.',
  falsosAmigos: [
    {
      palabra: 'estrella',
      idioma: 'es',
      aclaracion:
        'En una red en estrella todas las máquinas se conectan a una del centro. Aquí lo que hay en el centro es una tabla.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'union-por-difusion',
      vinculo: 'presupone',
      explicacion: 'Las tablas de alrededor suelen caber enteras en cada máquina.',
    },
  ],
  citas: [{ recurso: '16_gui_2024_cmu_15445_24_distributedolap', lugar: '§1, p. 1' }],
});
