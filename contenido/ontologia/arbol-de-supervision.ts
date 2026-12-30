import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-de-supervision',
  nombre: 'árbol de supervisión',
  ingles: 'supervision tree',
  variantes: ['árboles de supervisión', 'supervisor', 'supervision trees'],
  necesidad:
    'Un proceso muere y hay que volver a crearlo. Si es él quien se vigila, no puede, y si lo vigila otro, ese otro también puede morir.',
  definicion:
    'Los procesos de un programa puestos en forma de árbol. En las hojas están los que hacen el trabajo y encima de cada grupo, uno que se entera de sus muertes y los vuelve a crear.',
  frontera:
    'Reiniciar sirve para los fallos que no se repiten. Si uno muere cada vez que arranca, su supervisor se rinde y muere, y el que está encima reinicia un trozo mayor. Y al reiniciar se pierden el estado y los mensajes sin leer, salvo que otro los tenga.',
  falsosAmigos: [
    {
      palabra: 'modo supervisor',
      idioma: 'es',
      aclaracion:
        'El modo del procesador en el que se ejecuta el núcleo del sistema operativo. Coincide el nombre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'actor',
      vinculo: 'presupone',
      explicacion: 'Los nudos y las hojas son actores, y se enteran de las muertes por un mensaje.',
    },
  ],
  citas: [
    {
      recurso: '09-2003-armstrong-making-reliable-distributed-systems-erlang-thesis',
      lugar: 'pp. 118 a 122',
    },
    { recurso: '09-2003-armstrong-making-reliable-distributed-systems-erlang-thesis', lugar: 'p. 147' },
  ],
});
