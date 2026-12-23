import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sondeo-lineal',
  nombre: 'sondeo lineal',
  ingles: 'linear probing',
  variantes: ['linear probing'],
  necesidad:
    'En una tabla con [[direccionamiento-abierto|direccionamiento abierto]] hay que decidir qué casilla se prueba cuando la primera está ocupada.',
  definicion:
    'Probar la siguiente, y la siguiente, hasta dar con la clave o con una casilla vacía. Detrás de la última va la primera.',
  frontera:
    'Las claves se amontonan en tramos ocupados que crecen más cuanto más largos son. Con la tabla medio vacía casi no se nota, y al 90 % una búsqueda que falla mira unas cincuenta casillas.',
  falsosAmigos: [
    {
      palabra: 'búsqueda lineal',
      idioma: 'es',
      aclaracion:
        'Mira un array desde el principio, y tarda más cuantos más elementos hay. El sondeo empieza en la casilla de la clave y se para en la primera vacía.',
    },
    {
      palabra: 'sondeo',
      idioma: 'es',
      aclaracion: 'En los dispositivos, el [[sondeo]] es preguntar una y otra vez si ya han acabado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'direccionamiento-abierto',
      vinculo: 'parte-de',
      explicacion: 'Es el orden más sencillo en el que se pueden probar las casillas.',
    },
    {
      termino: 'linea-de-cache',
      vinculo: 'presupone',
      explicacion:
        'Las casillas que prueba están seguidas, y varias llegan en la misma línea. De ahí sale su ventaja.',
    },
  ],
  citas: [
    { recurso: 'morin-ods-2015', lugar: '§5.2, p. 114' },
    { recurso: 'mit-6851-lec10', lugar: 'p. 5' },
  ],
});
