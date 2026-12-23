import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hashing-robin-hood',
  nombre: 'hashing Robin Hood',
  ingles: 'Robin Hood hashing',
  variantes: ['Robin Hood hashing', 'inserción Robin Hood'],
  necesidad:
    'Con [[sondeo-lineal|sondeo lineal]] la media de casillas miradas es razonable, y sin embargo alguna clave puede quedar a cientos de casillas de la suya.',
  definicion:
    'Regla para insertar con [[direccionamiento-abierto|direccionamiento abierto]]. Cuando dos claves quieren una casilla se la queda la que está más lejos de la suya, y la otra sigue buscando.',
  frontera:
    'La media de las búsquedas que aciertan no cambia. Cambia el reparto, y con él se puede dar por perdida una clave en cuanto se ve otra que está más cerca de su casilla.',
  falsosAmigos: [
    {
      palabra: 'robar trabajo',
      idioma: 'es',
      aclaracion:
        'Es un reparto de tareas entre hilos en el que los que no tienen nada que hacer se llevan tareas de los demás.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sondeo-lineal',
      vinculo: 'presupone',
      explicacion:
        'Hoy se usa casi siempre con él, aunque Celis lo estudió probando las casillas en un orden al azar.',
    },
  ],
  citas: [{ recurso: 'celis-1986-robin-hood', lugar: '§2.1, pp. 12 y 13' }],
});
