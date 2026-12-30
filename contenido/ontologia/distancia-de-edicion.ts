import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'distancia-de-edicion',
  nombre: 'distancia de edición',
  ingles: 'edit distance',
  variantes: ['distancias de edición', 'edit distance'],
  necesidad:
    'Un corrector tiene que ofrecer las palabras que más se parecen a la que se ha escrito, y para eso «parecerse» tiene que ser un número.',
  definicion: 'Las letras que hay que poner, quitar o cambiar, como poco, para pasar de una cadena a otra.',
  frontera:
    'Cuenta igual cualquier cambio. Que dos letras estén al lado en el teclado o suenen parecido no se nota, salvo que se le ponga otro precio a cada cambio.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'programacion-dinamica',
      vinculo: 'presupone',
      explicacion:
        'Calcularla probando todas las maneras de alinear dos textos no es viable. Con una tabla cuesta una casilla por cada pareja de letras.',
    },
  ],
  citas: [{ recurso: 'dpv-2006-ch06', lugar: '§6.3, pp. 6-8' }],
});
