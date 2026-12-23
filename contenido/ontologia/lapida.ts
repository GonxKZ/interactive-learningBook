import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lapida',
  nombre: 'lápida',
  ingles: 'tombstone',
  variantes: ['lápidas', 'tombstone', 'marca de borrado'],
  necesidad:
    'En una tabla con [[direccionamiento-abierto|direccionamiento abierto]], vaciar la casilla de una clave corta el camino de las que pasaron por ella, y ya no se las encuentra.',
  definicion:
    'Marca que se deja en la casilla de una clave borrada. Al buscar se pasa por encima como si estuviera ocupada, y al insertar se puede usar como si estuviera vacía.',
  frontera:
    'No se quita sola. Las casillas vacías de verdad solo pueden ir a menos, y con ellas se alargan las búsquedas que fallan, aunque haya pocas claves. La cura es rehacer la tabla.',
  falsosAmigos: [
    {
      palabra: 'casilla vacía',
      idioma: 'es',
      aclaracion: 'En una vacía la búsqueda se para. En una lápida sigue.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'direccionamiento-abierto',
      vinculo: 'parte-de',
      explicacion: 'Con listas no hace falta, porque quitar un nodo no afecta a las otras casillas.',
    },
  ],
  citas: [
    { recurso: 'morin-ods-2015', lugar: '§5.2, pp. 115 y 117' },
    { recurso: '06-2021-nystrom-crafting-interpreters-20-hash-tables', lugar: '§20.4.5' },
  ],
});
