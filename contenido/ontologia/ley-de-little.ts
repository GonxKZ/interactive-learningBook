import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ley-de-little',
  nombre: 'ley de Little',
  ingles: "Little's law",
  variantes: ["Little's law"],
  necesidad:
    'Se sabe cuántas peticiones llegan por segundo y cuánto tarda cada una, y hace falta saber cuántas habrá dentro a la vez para reservarles sitio.',
  definicion:
    'En un sistema que no se está llenando, los que hay dentro de media son los que entran por segundo multiplicados por lo que está cada uno dentro.',
  frontera:
    'Relaciona tres medias y no necesita saber nada más del sistema. No dice cómo se reparten las esperas, y mientras una cola crece no se cumple.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'latencia',
      vinculo: 'presupone',
      explicacion: 'Es uno de los tres números, lo que está dentro cada petición.',
    },
    {
      termino: 'caudal',
      vinculo: 'presupone',
      explicacion: 'Es otro, lo que entra por segundo, que a la larga es lo que sale.',
    },
    {
      termino: 'concurrencia',
      vinculo: 'presupone',
      explicacion: 'Es el tercero, las que están a medias a la vez.',
    },
  ],
  citas: [
    { recurso: '09-2023-jep-444-virtual-threads', lugar: '«The thread-per-request style»' },
    { recurso: 'gunther-2008-usl', lugar: '§3.1, p. 4' },
  ],
});
