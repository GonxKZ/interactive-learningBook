import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'red-residual',
  nombre: 'red residual',
  ingles: 'residual network',
  variantes: ['redes residuales', 'residual network', 'residual graph'],
  necesidad:
    'El primer camino que se elige puede cerrar el paso a otros mejores, y hace falta poder deshacer parte de lo hecho.',
  definicion:
    'Lo que queda por usar de una red que ya lleva algo. En cada arista, lo que aún cabe, y en sentido contrario, lo que se podría quitar.',
  frontera:
    'Cambia cada vez que se empuja algo. Las aristas al revés no son tubos nuevos, y mandar algo por ellas es devolverlo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'flujo-maximo',
      vinculo: 'presupone',
      explicacion: 'Se calcula para uno que ya se tiene, aunque no sea el máximo.',
    },
  ],
  citas: [
    {
      recurso: 'mit-6046j-2015-lec13',
      lugar: 'transparencias 14 y 15',
    },
    {
      recurso: 'dpv-2006-ch07',
      lugar: 'p. 214',
    },
  ],
});
