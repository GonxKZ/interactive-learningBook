import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-sombra-en-dos-pasadas',
  titulo: 'Dos puntos del suelo preguntan si les da el sol',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'sol',
      nombre: 'La pasada desde el sol',
      queEs: 'Dibuja la escena con una cámara puesta en la lámpara. No calcula ningún color.',
    },
    {
      id: 'mapa',
      nombre: 'El mapa',
      queEs: 'Una imagen que guarda una distancia por casilla.',
      termino: 'mapa-de-sombras',
    },
    {
      id: 'ojos',
      nombre: 'La pasada desde los ojos',
      queEs: 'El dibujo de siempre, con una lectura más en cada fragmento.',
    },
  ],
  intercambios: [
    {
      id: 'apunta-la-tapia',
      de: 'sol',
      a: 'mapa',
      sale: 3,
      llega: 4,
      texto: 'La tapia, a 21,2 m',
      explicacion:
        'Es lo primero que encuentra el sol por esa casilla. El suelo de detrás no se apunta, porque pierde la prueba de profundidad.',
    },
    {
      id: 'apunta-el-suelo',
      de: 'sol',
      a: 'mapa',
      sale: 5,
      llega: 6,
      texto: 'El suelo, a 26,1 m',
      explicacion: 'Por otra casilla el sol llega hasta abajo sin encontrar nada.',
    },
    {
      id: 'pregunta-sombra',
      de: 'ojos',
      a: 'mapa',
      sale: 10,
      llega: 11,
      texto: '¿Qué hay en mi casilla?',
      explicacion:
        'El fragmento calcula dónde cae él visto desde el sol, con la misma matriz que usó la primera pasada.',
    },
    {
      id: 'responde-sombra',
      de: 'mapa',
      a: 'ojos',
      sale: 11,
      llega: 12,
      texto: '21,2 m',
      explicacion: 'Es la distancia de la tapia.',
    },
    {
      id: 'pregunta-luz',
      de: 'ojos',
      a: 'mapa',
      sale: 15,
      llega: 16,
      texto: '¿Y en la mía?',
      explicacion: 'Otro fragmento, que cae en la otra casilla.',
    },
    {
      id: 'responde-luz',
      de: 'mapa',
      a: 'ojos',
      sale: 16,
      llega: 17,
      texto: '26,1 m',
      explicacion: 'La misma distancia a la que está él.',
    },
  ],
  actividades: [
    {
      id: 'dibuja',
      de: 'sol',
      desde: 1,
      hasta: 7,
      texto: 'Dibuja solo distancias',
      explicacion:
        'Un sombreador de fragmentos vacío. Esta pasada suele costar poco por píxel, y vuelve a pasar todos los vértices.',
      espera: false,
    },
    {
      id: 'espera',
      de: 'ojos',
      desde: 1,
      hasta: 7,
      texto: 'Espera',
      explicacion: 'No puede empezar hasta que el mapa esté entero.',
      espera: true,
    },
    {
      id: 'compara-sombra',
      de: 'ojos',
      desde: 12,
      hasta: 14,
      texto: '23,8 es más que 21,2',
      explicacion: 'Hay algo entre el sol y este punto. No se le suma la luz del sol.',
      espera: false,
    },
    {
      id: 'compara-luz',
      de: 'ojos',
      desde: 17,
      hasta: 19,
      texto: '26,1 no es más que 26,1',
      explicacion: 'No hay nada en medio. Se le suma.',
      espera: false,
    },
  ],
  citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 35, pp. 283-291' }],
};

export default secuencia;
