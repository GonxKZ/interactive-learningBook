import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

/** Los segundos son inventados. Lo que se cuenta es que quien se para no se entera. */
const secuencia: Secuencia = {
  id: 'sec-una-pausa-con-el-turno-vencido',
  titulo: 'Escribir con un turno que ya había caducado',
  unidadDeTiempo: 's',
  participantes: [
    { id: 'ana', nombre: 'Ana', queEs: 'Un programa que quiere escribir en el almacén.' },
    { id: 'turnos', nombre: 'Turnos', queEs: 'Da el turno a una sola cada vez, y por diez segundos.' },
    { id: 'bea', nombre: 'Bea', queEs: 'Otro programa que quiere lo mismo.' },
    { id: 'almacen', nombre: 'Almacén', queEs: 'Guarda lo que le manden. No pregunta de quién es el turno.' },
  ],
  intercambios: [
    {
      id: 'turno-de-ana',
      de: 'turnos',
      a: 'ana',
      sale: 0,
      llega: 0.5,
      texto: 'tienes el turno',
      explicacion: 'Vale hasta el segundo 10. Ana tiene tiempo de sobra para lo que va a hacer.',
    },
    {
      id: 'turno-de-bea',
      de: 'turnos',
      a: 'bea',
      sale: 10,
      llega: 10.5,
      texto: 'tienes el turno',
      explicacion: 'El de Ana ha caducado y ella no ha dicho nada. Visto desde aquí, se ha muerto.',
    },
    {
      id: 'escribe-bea',
      de: 'bea',
      a: 'almacen',
      sale: 11,
      llega: 11.5,
      texto: 'escribe',
      explicacion: 'Tiene el turno, así que es correcto.',
    },
    {
      id: 'escribe-ana',
      de: 'ana',
      a: 'almacen',
      sale: 14.2,
      llega: 14.7,
      texto: 'escribe',
      explicacion:
        'Había mirado el turno antes de pararse, y sigue por donde iba. Pisa lo que ha escrito Bea.',
    },
  ],
  actividades: [
    {
      id: 'ana-mira',
      de: 'ana',
      desde: 0.5,
      hasta: 1,
      texto: 'mira que tiene el turno',
      explicacion: 'Lo tiene. Va a escribir en cuanto prepare los datos.',
      espera: false,
    },
    {
      id: 'ana-parada',
      de: 'ana',
      desde: 1,
      hasta: 14,
      texto: 'parada',
      explicacion:
        'El recolector de basura ha detenido todos sus hilos. Al volver no hay nada que le diga que han pasado trece segundos, salvo que mire el reloj.',
      espera: true,
    },
  ],
  citas: [{ recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes', lugar: '§2.3, pp. 20-21' }],
};

export default secuencia;
