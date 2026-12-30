import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-prediccion-y-correccion',
  titulo: 'La puerta que el cliente creía abierta',
  unidadDeTiempo: 'pasos',
  participantes: [
    {
      id: 'cliente',
      nombre: 'El cliente',
      queEs: 'La máquina de quien juega. Se adelanta con las mismas reglas que el servidor.',
      termino: 'prediccion-en-el-cliente',
    },
    { id: 'servidor', nombre: 'El servidor', queEs: 'Donde está el mundo de verdad.' },
  ],
  intercambios: [
    {
      id: 'orden-1',
      de: 'cliente',
      a: 'servidor',
      sale: 1,
      llega: 4,
      texto: 'Orden 1: derecha',
      explicacion: 'Al mandarla, el cliente ya ha movido al personaje al metro 1.',
    },
    {
      id: 'orden-3',
      de: 'cliente',
      a: 'servidor',
      sale: 3,
      llega: 6,
      texto: 'Orden 3: derecha',
      explicacion: 'En pantalla está en el 3. Para el servidor aún no se ha movido.',
    },
    {
      id: 'orden-4',
      de: 'cliente',
      a: 'servidor',
      sale: 4,
      llega: 7,
      texto: 'Orden 4: derecha',
      explicacion: 'Llegará justo cuando alguien cierre la puerta.',
    },
    {
      id: 'estado-1',
      de: 'servidor',
      a: 'cliente',
      sale: 4,
      llega: 7,
      texto: 'Tras la 1: metro 1',
      explicacion:
        'El cliente está dibujando el 7. Parte del metro 1, repite las órdenes de la 2 a la 7 y vuelve a dar 7. Todo cuadra y nadie nota nada.',
    },
    {
      id: 'estado-4',
      de: 'servidor',
      a: 'cliente',
      sale: 7,
      llega: 10,
      texto: 'Tras la 4: metro 4, puerta cerrada',
      explicacion:
        'Parte del metro 4 con la puerta cerrada y repite las órdenes de la 5 a la 10. La primera lo deja en el 5 y las demás ya no lo mueven.',
    },
  ],
  actividades: [
    {
      id: 'anda',
      de: 'cliente',
      desde: 1,
      hasta: 9,
      texto: 'Anda del 1 al 9',
      explicacion:
        'Un metro por paso, sin esperar a nadie. Desde el paso 6 está cruzando una puerta que cree abierta.',
      espera: false,
    },
    {
      id: 'corrige',
      de: 'cliente',
      desde: 10,
      hasta: 13,
      texto: 'Vuelve al 5',
      explicacion: 'Cuatro metros de golpe. Quien juega sigue apretando y el personaje no pasa de la puerta.',
      espera: false,
    },
    {
      id: 'cierra',
      de: 'servidor',
      desde: 7,
      hasta: 8,
      texto: 'Se cierra la puerta',
      explicacion: 'La ha cerrado otra persona. El cliente no puede saberlo hasta dentro de tres pasos.',
      espera: false,
    },
  ],
  citas: [
    {
      recurso: '15_gui_2009_fiedler_what_every_programmer_needs_to_know_game_networking',
      lugar: '«Client-Side Prediction»',
    },
    { recurso: 'id-software-1997-quake', lugar: 'QW/client/cl_pred.c, CL_PredictMove' },
  ],
};

export default secuencia;
