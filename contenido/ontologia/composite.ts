import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'composite',
  nombre: 'Composite',
  ingles: 'Composite',
  variantes: ['patrón Composite'],
  necesidad:
    'Hay que hacer lo mismo con una cosa suelta y con un grupo de cosas, que a su vez puede llevar grupos dentro.',
  definicion:
    'Patrón que da la misma interfaz a una pieza y a un grupo de piezas. El grupo hace la operación pidiéndosela a cada uno de los suyos.',
  frontera:
    'Es una manera de usar un árbol, y no hace falta que los nodos sean objetos sueltos. El mismo árbol cabe en un array si cada pieza recuerda dónde está su padre.',
  falsosAmigos: [
    {
      palabra: 'composite',
      idioma: 'en',
      aclaracion:
        'En estadística y en materiales es una mezcla. Aquí es un árbol en el que un grupo se usa igual que una pieza.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'En el artículo de 1993 es de los que tratan estructuras que se contienen a sí mismas.',
    },
  ],
  citas: [{ recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop', lugar: '§3.3, p. 7' }],
});
