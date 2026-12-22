import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'antidependencia',
  nombre: 'antidependencia',
  ingles: 'anti dependence',
  variantes: ['antidependencias', 'antidependence', 'WAR'],
  necesidad:
    'Una instrucción que no lee nada de las anteriores puede estropearlas si se adelanta, porque escribe donde una de ellas todavía tenía que leer. Ese peligro es distinto del de leer un dato que no ha llegado, y se arregla de otra manera.',
  definicion:
    'Relación entre dos instrucciones en la que la segunda escribe en un registro o en una dirección que la primera lee. Si la segunda se adelanta, la primera lee un valor que no es el suyo.',
  frontera:
    'Existe porque se repite el nombre y no porque haga falta un dato, así que desaparece si la segunda escribe en otro sitio. En los registros lo consigue el renombrado. En la memoria la dirección la elige el programa, y el núcleo evita el problema guardando las escrituras en una cola hasta que les toca.',
  falsosAmigos: [
    {
      palabra: 'independencia',
      idioma: 'es',
      aclaracion:
        'El prefijo no la convierte en ausencia de dependencia. Es una dependencia en sentido contrario al habitual: primero se lee y después se escribe.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'dependencia-de-salida',
      vinculo: 'se-distingue-de',
      explicacion: 'En la de salida las dos instrucciones escriben; aquí la primera solo lee.',
    },
    {
      termino: 'registro-arquitectonico',
      vinculo: 'presupone',
      explicacion: 'Aparece porque la ISA tiene pocos nombres y hay que repetirlos.',
    },
  ],
  citas: [{ recurso: 'mutlu-eth-2021-lec15b-ooo', lugar: 'diaps. 5 y 6' }],
});
