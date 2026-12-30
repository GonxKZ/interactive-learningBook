import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'enlace-de-acceso',
  nombre: 'enlace de acceso',
  ingles: 'access link',
  variantes: ['enlaces de acceso', 'access link', 'access links', 'enlace estático', 'static link'],
  necesidad:
    'Un procedimiento declarado dentro de otro usa una variable del de fuera. Del de fuera puede haber varias activaciones en la pila, y la que hay justo debajo no tiene por qué ser la buena.',
  definicion:
    'Dirección que guarda el [[marco-de-llamada|marco]] de un procedimiento y que lleva al marco del [[bloque]] que lo contiene en el texto. Siguiéndola se llega a las variables que se ven desde dentro y son de fuera.',
  frontera:
    'La dirección que lleva al marco de quien ha llamado es otra, el enlace de control. Las dos coinciden cuando a un procedimiento lo llama directamente el que lo contiene. En C estándar no hay funciones dentro de otras, y no hace falta.',
  falsosAmigos: [
    {
      palabra: 'enlazado estático',
      idioma: 'es',
      aclaracion:
        'Es meter una biblioteca dentro del ejecutable. Muchos textos llaman *static link* al enlace de acceso, y no tiene nada que ver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bloque',
      vinculo: 'presupone',
      explicacion: 'Sigue el orden en que están metidos en el texto.',
    },
    { termino: 'marco-de-llamada', vinculo: 'parte-de', explicacion: 'Es uno de los datos del marco.' },
  ],
  citas: [{ recurso: '05-2005-wirth-good-ideas-through-the-looking-glass', lugar: '§5.3, pp. 21 y 22' }],
});
