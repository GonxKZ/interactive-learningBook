import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `b.srcAccessMask = VK_ACCESS_COLOR_ATTACHMENT_WRITE_BIT;
b.dstAccessMask = VK_ACCESS_SHADER_READ_BIT;
b.oldLayout = VK_IMAGE_LAYOUT_COLOR_ATTACHMENT_OPTIMAL;
b.newLayout = VK_IMAGE_LAYOUT_SHADER_READ_ONLY_OPTIMAL;
b.srcQueueFamilyIndex = VK_QUEUE_FAMILY_IGNORED;
b.dstQueueFamilyIndex = VK_QUEUE_FAMILY_IGNORED;
b.image = color;
b.subresourceRange = {VK_IMAGE_ASPECT_COLOR_BIT, 0, 1, 0, 1};

vkCmdPipelineBarrier(ordenes,
                     VK_PIPELINE_STAGE_COLOR_ATTACHMENT_OUTPUT_BIT,
                     VK_PIPELINE_STAGE_FRAGMENT_SHADER_BIT,
                     0, 0, nullptr, 0, nullptr, 1, &b);
`;

const diseccion: Diseccion = {
  id: 'dis-barrera-de-imagen',
  titulo: 'Una textura que se acaba de pintar y se va a leer',
  pregunta: '¿Qué dice cada campo de esta barrera?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Cuando el color esté pintado, saca de las cachés lo que se haya escrito, coloca la imagen para leerla y deja que empiece el sombreador de píxeles.',
  tramos: {
    'acceso-antes': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 55 }],
    'acceso-despues': [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 44 }],
    'forma-antes': [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 55 }],
    'forma-despues': [{ linea: 4, columna: 1, lineaFinal: 4, columnaFinal: 55 }],
    colas: [{ linea: 5, columna: 1, lineaFinal: 6, columnaFinal: 48 }],
    imagen: [{ linea: 7, columna: 1, lineaFinal: 7, columnaFinal: 16 }],
    parte: [{ linea: 8, columna: 22, lineaFinal: 8, columnaFinal: 60 }],
    'parte/color': [{ linea: 8, columna: 23, lineaFinal: 8, columnaFinal: 47 }],
    'parte/niveles': [{ linea: 8, columna: 50, lineaFinal: 8, columnaFinal: 53 }],
    'parte/capas': [{ linea: 8, columna: 56, lineaFinal: 8, columnaFinal: 59 }],
    llamada: [{ linea: 10, columna: 1, lineaFinal: 13, columnaFinal: 55 }],
    'etapa-antes': [{ linea: 11, columna: 22, lineaFinal: 11, columnaFinal: 66 }],
    'etapa-despues': [{ linea: 12, columna: 22, lineaFinal: 12, columnaFinal: 58 }],
    listas: [{ linea: 13, columna: 25, lineaFinal: 13, columnaFinal: 53 }],
  },
  piezas: [
    {
      id: 'acceso-antes',
      padre: null,
      nombre: 'Lo que se ha escrito',
      categoria: 'norma',
      queEs: 'Los colores que ha pintado el pase de geometría.',
      porQue:
        'Pueden estar todavía en una caché de la unidad que pinta. Con esto se mandan a donde los demás los vean.',
      sinElla: 'Aunque el pase haya acabado, el siguiente podría leer lo que había antes en la memoria.',
    },
    {
      id: 'acceso-despues',
      padre: null,
      nombre: 'Lo que se va a hacer',
      categoria: 'norma',
      queEs: 'Leer desde un sombreador.',
      porQue:
        'Quien lee texturas tiene su propia caché, y ahí puede quedar algo viejo de la misma memoria. Con esto se tira.',
      sinElla: 'El sombreador podría leer de su caché unos píxeles antiguos.',
    },
    {
      id: 'forma-antes',
      padre: null,
      nombre: 'Cómo está la imagen',
      ingles: 'old layout',
      categoria: 'norma',
      queEs: 'Colocada para pintar en ella.',
      porQue:
        'Hay que decir de dónde se viene para poder convertirla. Con `VK_IMAGE_LAYOUT_UNDEFINED` se avisa de que lo que hay da igual.',
      sinElla: 'No se sabría qué hay que convertir.',
    },
    {
      id: 'forma-despues',
      padre: null,
      nombre: 'Cómo tiene que quedar',
      ingles: 'new layout',
      categoria: 'norma',
      queEs: 'Colocada para que la lea un sombreador.',
      porQue: 'La mejor manera de tener los píxeles depende de lo que se vaya a hacer con ellos.',
      sinElla: 'Se quedaría como está, y leerla así va contra las reglas de Vulkan.',
    },
    {
      id: 'colas',
      padre: null,
      nombre: 'No cambia de dueño',
      categoria: 'norma',
      queEs: 'Los dos campos que sirven para pasar una imagen de una clase de cola a otra.',
      porQue:
        'Aquí las dos partes están en la misma. Hay que decirlo, porque dejarlos a cero significa otra cosa, la primera clase de cola.',
      sinElla: 'Quedarían a cero.',
    },
    {
      id: 'imagen',
      padre: null,
      nombre: 'Cuál',
      categoria: 'norma',
      queEs: 'La textura del color, y ninguna más.',
      porQue:
        'Otra textura del mismo pase, como las normales, necesita su barrera. Se pueden mandar todas en la misma llamada.',
      sinElla: 'No se sabría qué imagen hay que convertir.',
    },
    {
      id: 'parte',
      padre: null,
      nombre: 'Qué parte de ella',
      categoria: 'norma',
      queEs: 'Una imagen puede llevar dentro varias versiones más pequeñas y varias capas.',
      porQue: 'Se puede leer una versión mientras se pinta otra, y entonces cada una necesita lo suyo.',
      sinElla: 'Habría que tratarla siempre entera.',
    },
    {
      id: 'parte/color',
      padre: 'parte',
      nombre: 'Su color',
      categoria: 'norma',
      queEs: 'En un mapa de sombras sería `VK_IMAGE_ASPECT_DEPTH_BIT`.',
      porQue: 'Hay formatos con dos clases de datos juntas, la profundidad y la plantilla.',
      sinElla: 'No se sabría a cuál de las dos se refiere.',
    },
    {
      id: 'parte/niveles',
      padre: 'parte',
      nombre: 'Los tamaños',
      categoria: 'norma',
      queEs: 'Desde el nivel 0, uno solo.',
      porQue: 'Una textura que se ve de lejos suele llevar copias cada vez más pequeñas. Esta no.',
      sinElla: 'No se sabría cuáles convertir.',
    },
    {
      id: 'parte/capas',
      padre: 'parte',
      nombre: 'Las capas',
      categoria: 'norma',
      queEs: 'Desde la capa 0, una sola.',
      porQue: 'Las seis caras de un cubo de reflejos serían seis capas de una imagen.',
      sinElla: 'No se sabría cuáles convertir.',
    },
    {
      id: 'llamada',
      padre: null,
      nombre: 'La orden',
      categoria: 'norma',
      queEs: 'Se graba entre los dos pases, como una orden más.',
      porQue:
        'Lo que separa es lo que se ha grabado antes de ella y lo que se grabe después, en toda la cola.',
      sinElla: 'Los dos pases se solaparían.',
    },
    {
      id: 'etapa-antes',
      padre: 'llamada',
      nombre: 'Quién tiene que acabar',
      categoria: 'norma',
      queEs: 'La última parte de pintar, la que deja el color en la imagen.',
      porQue:
        'Cuanto más tarde acabe lo que se espera, más se espera. Con «todo» funcionaría y sería más lento.',
      sinElla: 'No se sabría a qué esperar.',
    },
    {
      id: 'etapa-despues',
      padre: 'llamada',
      nombre: 'Quién espera',
      categoria: 'norma',
      queEs: 'El sombreador que calcula cada píxel.',
      porQue: 'Los vértices del pase siguiente no leen la textura, así que pueden ir por delante.',
      sinElla: 'No se sabría a quién parar.',
    },
    {
      id: 'listas',
      padre: 'llamada',
      nombre: 'Las tres listas',
      categoria: 'norma',
      queEs: 'Barreras de memoria, de búferes y de imágenes. Hay cero, cero y una.',
      porQue:
        'Una sola llamada puede llevar todas las que hagan falta delante de un pase, y la GPU se para una vez.',
      sinElla: 'Habría que hacer una llamada por textura.',
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'acceso-antes',
      hacia: 'etapa-antes',
      explicacion: 'Solo se pueden sacar de la caché cuando esa etapa ha terminado de escribirlos.',
    },
    {
      tipo: 'necesita',
      desde: 'acceso-despues',
      hacia: 'etapa-despues',
      explicacion: 'La lectura es de esa etapa. Las dos cosas tienen que ir de acuerdo.',
    },
    {
      tipo: 'precede',
      desde: 'etapa-antes',
      hacia: 'etapa-despues',
      explicacion: 'La segunda no empieza hasta que acaba la primera.',
    },
    {
      tipo: 'transforma',
      desde: 'forma-antes',
      hacia: 'forma-despues',
      explicacion: 'Se convierte de una a otra entre las dos etapas.',
    },
    {
      tipo: 'describe',
      desde: 'forma-antes',
      hacia: 'imagen',
      explicacion: 'Es como la ha dejado el pase de geometría.',
    },
    { tipo: 'describe', desde: 'colas', hacia: 'imagen', explicacion: 'Sigue siendo de la misma cola.' },
    {
      tipo: 'describe',
      desde: 'parte',
      hacia: 'imagen',
      explicacion: 'De esta imagen, el único nivel y la única capa que tiene.',
    },
    { tipo: 'describe', desde: 'parte/color', hacia: 'parte', explicacion: 'Qué clase de datos.' },
    {
      tipo: 'describe',
      desde: 'parte/niveles',
      hacia: 'parte',
      explicacion: 'Cuántas versiones más pequeñas.',
    },
    { tipo: 'describe', desde: 'parte/capas', hacia: 'parte', explicacion: 'Cuántas capas.' },
    { tipo: 'posee', desde: 'listas', hacia: 'imagen', explicacion: 'La imagen va en la última lista.' },
    { tipo: 'posee', desde: 'llamada', hacia: 'listas', explicacion: 'Una llamada puede llevar muchas.' },
  ],
  recorridos: [
    {
      id: 'acaba-la-geometria',
      titulo: 'Desde que acaba la geometría hasta que se lee',
      pasos: [
        { pieza: 'etapa-antes', texto: 'El pase de geometría deja su último color.' },
        { pieza: 'acceso-antes', texto: 'Lo que estuviera en la caché de quien pinta va a la memoria.' },
        { pieza: 'forma-despues', texto: 'La imagen se coloca de la otra manera.' },
        { pieza: 'acceso-despues', texto: 'La caché de quien lee tira lo que tuviera de esa memoria.' },
        {
          pieza: 'etapa-despues',
          texto: 'El sombreador de la luz puede empezar. Sus vértices quizá ya estaban hechos.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: '15_lib_2024_overvoorde_vulkan_tutorial_complete_book', lugar: 'pp. 143 y 150–154' }],
};

export default diseccion;
