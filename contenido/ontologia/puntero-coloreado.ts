import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero-coloreado',
  nombre: 'puntero coloreado',
  ingles: 'colored pointer',
  variantes: ['punteros coloreados', 'colored pointer', 'colored pointers'],
  necesidad:
    'La barrera de lectura tiene que saber en un instante si una referencia es buena, sin ir a mirar el objeto al que lleva.',
  definicion:
    'Una referencia que guarda en sus propios bits, junto a la dirección, lo que el recolector sabe de ella: si se ha marcado y si la dirección está al día.',
  frontera:
    'El color es de la referencia y no del objeto. Dos referencias al mismo objeto pueden tener colores distintos.',
  falsosAmigos: [
    {
      palabra: 'color',
      idioma: 'es',
      aclaracion:
        'En el marcado con tres colores, el blanco, el gris y el negro son de los objetos. Estos son otros.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'barrera-de-lectura',
      vinculo: 'presupone',
      explicacion: 'Es quien mira el color, y quien lo quita antes de usar la dirección.',
    },
  ],
  citas: [
    { recurso: '09-2018-jep-333-zgc-experimental', lugar: '«Description»' },
    { recurso: '09-2023-jep-439-generational-zgc', lugar: '«Design»' },
  ],
});
