import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-de-merkle',
  nombre: 'árbol de Merkle',
  ingles: 'Merkle tree',
  variantes: ['árboles de Merkle', 'árbol de resúmenes', 'hash tree', 'Merkle tree'],
  necesidad:
    'Dos copias de cien mil datos pueden no coincidir en unos pocos, y mandarlo todo para averiguarlo es un disparate.',
  definicion:
    'Árbol en el que cada hoja es el resumen de un grupo de datos y cada nodo es el resumen de sus hijos. Si dos raíces son iguales, lo son todos los datos.',
  frontera:
    'Dice en qué grupos hay diferencias. Cuál de los dos valores vale lo tiene que decidir otra cosa, por ejemplo una marca de tiempo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion-hash',
      vinculo: 'presupone',
      explicacion: 'Los resúmenes salen de una en la que no se conozcan dos textos con el mismo.',
    },
  ],
  citas: [{ recurso: '16_pap_2007_decandia_dynamo_amazon_sosp', lugar: '§4.7, p. 8' }],
});
