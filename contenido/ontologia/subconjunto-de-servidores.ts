import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'subconjunto-de-servidores',
  nombre: 'subconjunto de servidores',
  ingles: 'backend subset',
  variantes: ['subconjuntos de servidores', 'subsetting'],
  necesidad:
    'Con mil clientes y mil servidores todos conectados con todos hay un millón de conexiones, y cada una gasta memoria y comprobaciones aunque no lleve nada.',
  definicion:
    'Los servidores a los que se conecta un cliente cuando no se conecta a todos. Suelen ser entre 20 y 100.',
  frontera:
    'Elegirlos al azar carga a unos servidores mucho más que a otros. Se eligen con una cuenta que cada cliente hace por su lado.',
  falsosAmigos: [
    {
      palabra: 'réplicas',
      idioma: 'es',
      aclaracion:
        'Las réplicas son todos los servidores que podrían contestar. El subconjunto son los que usa este cliente.',
    },
  ],
  lenguajes: null,
  vecinos: [],
  citas: [
    {
      recurso: '16_lib_2016_google_sre_20_load_balancing_datacenter',
      lugar: '«Limiting the Connections Pool with Subsetting» y «Picking the Right Subset»',
    },
  ],
});
