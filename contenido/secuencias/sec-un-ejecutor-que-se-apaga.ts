import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-un-ejecutor-que-se-apaga',
  titulo: 'Ana se apaga a mitad de c3',
  unidadDeTiempo: null,
  participantes: [
    { id: 'reparto', nombre: 'Repartidor', queEs: 'Tiene la lista de cambios. El primero es c3.' },
    { id: 'ana', nombre: 'Ana', queEs: 'Un proceso que ejecuta pruebas. Está libre.' },
    { id: 'blas', nombre: 'Blas', queEs: 'Otro igual, también libre.' },
  ],
  intercambios: [
    {
      id: 'da-a-ana',
      de: 'reparto',
      a: 'ana',
      sale: 0,
      llega: 1,
      texto: 'prueba c3',
      explicacion: 'El cambio sigue el primero de la lista. Entregarlo no es haberlo hecho.',
    },
    {
      id: 'se-cierra',
      de: 'ana',
      a: 'reparto',
      sale: 5,
      llega: 6,
      texto: 'conexión cerrada',
      explicacion:
        'No lo manda Ana, que ya no existe. Lo hace el sistema al recoger su proceso. Entre dos máquinas no llegaría nada.',
    },
    {
      id: 'da-a-blas',
      de: 'reparto',
      a: 'blas',
      sale: 7,
      llega: 8,
      texto: 'prueba c3',
      explicacion: 'Vuelve a empezar desde el principio. Lo que Ana llevara hecho se ha perdido.',
    },
    {
      id: 'pasa',
      de: 'blas',
      a: 'reparto',
      sale: 14,
      llega: 15,
      texto: 'c3 pasa',
      explicacion: 'Ahora sí sale de la lista.',
    },
  ],
  actividades: [
    {
      id: 'prueba-ana',
      de: 'ana',
      desde: 1,
      hasta: 5,
      texto: 'Pasa las pruebas',
      explicacion: 'Se queda a medias. Nadie más sabe por dónde iba.',
      espera: false,
    },
    {
      id: 'espera-ana',
      de: 'reparto',
      desde: 1,
      hasta: 6,
      texto: 'Espera a Ana',
      explicacion:
        'Ana puede tardar mucho sin que pase nada malo, y desde aquí no se distingue de una que no va a contestar.',
      espera: true,
    },
    {
      id: 'prueba-blas',
      de: 'blas',
      desde: 8,
      hasta: 14,
      texto: 'Pasa las pruebas',
      explicacion: 'Las mismas, enteras.',
      espera: false,
    },
    {
      id: 'espera-blas',
      de: 'reparto',
      desde: 8,
      hasta: 15,
      texto: 'Espera a Blas',
      explicacion: 'Si fuera el repartidor quien se apagara, la lista se iría con él.',
      espera: true,
    },
  ],
  citas: [{ recurso: '16_lib_2016_aosa_500l_continuous_integration', lugar: '«Error Handling»' }],
};

export default secuencia;
