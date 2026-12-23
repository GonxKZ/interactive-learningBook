import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'subrutina',
  nombre: 'subrutina',
  ingles: 'subroutine',
  variantes: ['subrutinas', 'subroutine', 'subroutines', 'subrutina cerrada', 'subrutinas cerradas'],
  necesidad:
    'La misma cuenta hace falta en varios sitios del programa, y en programas de otras personas. Copiarla ocupa memoria y obliga a corregir cada copia.',
  definicion:
    'Trozo de programa que está escrito una sola vez, al que se salta desde donde haga falta y que al acabar vuelve a quien lo llamó. Para volver necesita que alguien le deje dicho adónde.',
  frontera:
    'Si las órdenes se copian en cada sitio en el que hacen falta, no hay salto ni vuelta. A eso se le llamaba subrutina abierta, y hoy, código en línea. La que tiene una sola copia es la cerrada, y es de la que se habla cuando no se dice nada más.',
  falsosAmigos: [
    {
      palabra: 'función',
      idioma: 'es',
      aclaracion:
        'En C, todo lo que se llama es una función, devuelva algo o no. En FORTRAN las dos palabras son cosas distintas. Una función da un valor dentro de una fórmula, y a una subrutina se la llama aparte.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una función es lo que ofrece un lenguaje, con su nombre, sus parámetros y a veces un resultado. Por debajo suele ser una subrutina, y a veces el compilador la copia en su sitio y no hay ninguna.',
    },
    {
      termino: 'marco-de-llamada',
      vinculo: 'se-implementa-con',
      explicacion:
        'Hoy la dirección de vuelta se guarda ahí, y cada llamada tiene la suya. Antes se guardaba en un sitio fijo.',
    },
  ],
  citas: [
    {
      recurso: '05-1972-dijkstra-ewd340-the-humble-programmer-transcription',
      lugar: 'párrafo sobre el EDSAC',
    },
    { recurso: '05-2005-wirth-good-ideas-through-the-looking-glass', lugar: '§3.5' },
  ],
});
