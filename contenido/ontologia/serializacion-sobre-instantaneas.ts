import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'serializacion-sobre-instantaneas',
  nombre: 'serialización sobre instantáneas',
  ingles: 'serializable snapshot isolation (SSI)',
  variantes: ['SSI'],
  necesidad:
    'Las instantáneas dejan pasar algunas mezclas malas, y arreglarlo con cerrojos de lectura devuelve las esperas que se habían quitado.',
  definicion:
    'Aislamiento por instantánea que además apunta qué transacciones han leído algo que otra a la vez ha cambiado. Si a una le llega una de esas relaciones y le sale otra, aborta a alguna de las implicadas, y con eso el resultado es serializable.',
  frontera:
    'Aborta de más, porque no todas las parejas de esas relaciones acaban en un ciclo. La aplicación tiene que saber repetir una transacción que vuelve con un error de serialización.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'aislamiento-por-instantanea',
      vinculo: 'presupone',
      explicacion: 'Es lo mismo con una vigilancia añadida.',
    },
    {
      termino: 'bloqueo-en-dos-fases',
      vinculo: 'alternativa-a',
      explicacion: 'Consigue el mismo nivel haciendo esperar en vez de abortar.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_2012_ports_grittner_serializable_snapshot_isolation_postgresql_vldb',
      lugar: '§3.3, pp. 4-5',
    },
  ],
});
