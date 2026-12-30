import type { Lamina } from '#dominio/anatomia/lamina.ts';

const lamina: Lamina = {
  id: 'lam-capas-de-descarte',
  titulo: 'De una ciudad entera a cuatro órdenes',
  pregunta: '¿Cuánto quita cada capa, y quién lo decide?',
  omite: [
    'La ciudad está inventada, y sus números salen de contarlos con dos cámaras.',
    'La maqueta es un barrio de nueve manzanas por cuatro. Los números son de la ciudad entera, que tiene 50 por 50.',
    'El helicóptero está a casi dos kilómetros del barrio. Aquí solo dice desde qué lado mira.',
    'La imagen solo está pintada para la cámara de la acera. Desde el aire, la pantalla se queda apagada.',
    'En el programa, los árboles, las farolas y las papeleras comparten malla. Con una distinta para cada uno habría más llamadas.',
    'Un motor puede poner las capas en otro orden, o saltarse alguna.',
    'Las sombras vuelven a hacer todo el camino, con la luz en el sitio de la cámara.',
  ],
  fuentes: [
    { recurso: '15_lib_2005_nvidia_gpugems2_ch06_hardware_occlusion_queries', lugar: '§6.2' },
    { recurso: '15_lib_2004_nvidia_gpugems1_ch29_efficient_occlusion_culling', lugar: '§29.6.4' },
    { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 31, pp. 254–257' },
  ],
  piezas: [
    {
      id: 'ciudad',
      padre: null,
      nombre: 'La ciudad',
      categoria: 'ilustracion',
      queEs: '10 000 edificios de 700 triángulos y 30 000 árboles, farolas y papeleras de 100.',
      porQue: 'Es lo que se dibujaría si nadie quitara nada.',
      sinElla: 'No habría nada que dibujar.',
      cifras: [
        { nombre: 'Objetos', valor: '40 000', categoria: 'ilustracion' },
        { nombre: 'Triángulos', valor: '10 000 000', categoria: 'ilustracion' },
      ],
    },
    {
      id: 'arbol',
      padre: null,
      nombre: 'El árbol de cajas',
      ingles: 'bounding volume hierarchy',
      categoria: 'implementacion',
      queEs: 'Los objetos agrupados con sus vecinos, y cada grupo con la caja que lo encierra.',
      porQue: 'Con mirar una caja se decide por todo lo que hay dentro.',
      sinElla: 'Habría que mirar las 40 000 cajas de una en una.',
      cita: { recurso: '15_lib_2005_nvidia_gpugems2_ch06_hardware_occlusion_queries', lugar: '§6.4.2' },
    },
    {
      id: 'frustum',
      padre: null,
      nombre: 'Lo que cae dentro de los seis planos',
      ingles: 'view frustum culling',
      categoria: 'implementacion',
      queEs: 'Una cuenta de la CPU con la caja de cada rama.',
      porQue: 'Quita lo que queda detrás y a los lados sin preguntarle nada a la GPU.',
      sinElla: 'La GPU movería los vértices de la ciudad entera para luego tirar casi todos.',
      cifras: [
        { nombre: 'Quedan en la calle', valor: '8423 objetos', categoria: 'implementacion' },
        { nombre: 'Quedan desde el aire', valor: '31 764 objetos', categoria: 'implementacion' },
        { nombre: 'Planos probados en la calle', valor: '1836', categoria: 'implementacion' },
      ],
      termino: 'descarte-por-frustum',
      cita: { recurso: '15_lib_2004_nvidia_gpugems1_ch29_efficient_occlusion_culling', lugar: '§29.6.4' },
    },
    {
      id: 'oclusion',
      padre: null,
      nombre: 'Lo que no está tapado',
      ingles: 'occlusion culling',
      categoria: 'implementacion',
      queEs: 'Una pregunta a la GPU por la caja, contra lo que ya se ha dibujado.',
      porQue: 'En una calle, las fachadas de delante tapan casi todo lo demás.',
      sinElla: 'Se dibujarían miles de objetos que no dejan ni un píxel.',
      cifras: [
        { nombre: 'Quedan en la calle', valor: '126 objetos', categoria: 'implementacion' },
        { nombre: 'Quedan desde el aire', valor: '5655 objetos', categoria: 'implementacion' },
      ],
      termino: 'consulta-de-oclusion',
      cita: { recurso: '15_lib_2005_nvidia_gpugems2_ch06_hardware_occlusion_queries', lugar: '§6.3' },
    },
    {
      id: 'profundidad',
      padre: null,
      nombre: 'La profundidad de cada píxel',
      ingles: 'depth buffer',
      categoria: 'implementacion',
      queEs: 'Lo lejos que está lo que hay pintado en cada píxel.',
      porQue: 'Con ella la GPU sabe si algo de la caja quedaría delante.',
      sinElla: 'No habría con qué comparar.',
      cita: { recurso: '15_lib_2004_nvidia_gpugems1_ch29_efficient_occlusion_culling', lugar: '§29.2' },
    },
    {
      id: 'detalle',
      padre: null,
      nombre: 'La versión que toca',
      ingles: 'level of detail',
      categoria: 'implementacion',
      queEs: 'De cada objeto, la malla más pequeña que no se aparta un píxel de la buena.',
      porQue: 'Lo que está lejos no necesita sus 700 triángulos.',
      sinElla: 'Se dibujarían triángulos más pequeños que un píxel.',
      cifras: [
        { nombre: 'En la calle', valor: '12 540 triángulos', categoria: 'implementacion' },
        { nombre: 'Desde el aire', valor: '65 370 triángulos', categoria: 'implementacion' },
      ],
      termino: 'nivel-de-detalle',
      cita: { recurso: '15_pap_2021_karis_stubbe_wihlidal_nanite_siggraph', lugar: 'pp. 63 y 67' },
    },
    {
      id: 'instancias',
      padre: null,
      nombre: 'Los iguales, juntos',
      ingles: 'instancing',
      categoria: 'implementacion',
      queEs: 'Una llamada por cada malla distinta, con la lista de sus copias.',
      porQue: 'Preparar cada llamada le cuesta a la CPU casi lo mismo dibuje una copia o mil.',
      sinElla: 'Habría una llamada por objeto.',
      cifras: [
        { nombre: 'En la calle', valor: '4 llamadas', categoria: 'implementacion' },
        { nombre: 'Desde el aire', valor: '2 llamadas', categoria: 'implementacion' },
      ],
      termino: 'dibujo-por-instancias',
      cita: { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 31, pp. 254–257' },
    },
    {
      id: 'gpu',
      padre: null,
      nombre: 'La GPU',
      categoria: 'implementacion',
      queEs: 'Dibuja lo que queda.',
      porQue: 'Todo lo anterior es para que aquí llegue poco y en pocas órdenes.',
      sinElla: 'No se vería nada.',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'arbol',
      hacia: 'ciudad',
      explicacion: 'Cada objeto está en una de sus hojas.',
    },
    {
      tipo: 'alimenta',
      desde: 'arbol',
      hacia: 'frustum',
      explicacion: 'Se empieza por la caja de toda la ciudad y se va bajando.',
    },
    {
      tipo: 'precede',
      desde: 'frustum',
      hacia: 'oclusion',
      explicacion: 'Solo se pregunta por lo que está delante de la cámara.',
    },
    {
      tipo: 'necesita',
      desde: 'oclusion',
      hacia: 'profundidad',
      explicacion: 'Una caja está tapada si todo lo que tiene delante está más cerca.',
    },
    {
      tipo: 'alimenta',
      desde: 'gpu',
      hacia: 'profundidad',
      explicacion: 'Lo que se va dibujando tapa a lo que viene detrás.',
    },
    {
      tipo: 'precede',
      desde: 'oclusion',
      hacia: 'detalle',
      explicacion: 'De lo que no se va a dibujar da igual la versión.',
    },
    {
      tipo: 'precede',
      desde: 'detalle',
      hacia: 'instancias',
      explicacion: 'Solo pueden ir juntos los que usan la misma malla.',
    },
    {
      tipo: 'alimenta',
      desde: 'instancias',
      hacia: 'gpu',
      explicacion: 'Una orden y un búfer de copias por malla.',
    },
    {
      tipo: 'compite',
      desde: 'oclusion',
      hacia: 'instancias',
      explicacion: 'Preguntar objeto a objeto pide que cada uno vaya en su llamada.',
    },
  ],
  recorridos: [
    {
      id: 'desde-la-acera',
      titulo: 'Desde la acera',
      pasos: [
        { pieza: 'ciudad', texto: 'Hay 40 000 objetos. En la maqueta se ve un barrio.' },
        {
          pieza: 'arbol',
          texto:
            'La CPU baja por el árbol desde la caja de toda la ciudad. Las oscuras quedan fuera y las doradas, dentro. Ninguna de las dos se abre.',
        },
        {
          pieza: 'frustum',
          texto: 'Ha probado 1836 planos y quedan 8423 objetos. Los que sobran se hunden en la mesa.',
        },
        {
          pieza: 'profundidad',
          texto:
            'Las fachadas de los lados llenan la pantalla. De cada píxel se apunta lo lejos que está, aquí más oscuro cuanto más cerca.',
        },
        {
          pieza: 'oclusion',
          texto: 'Solo 126 cajas dejan algún píxel delante. Las que hay en el barrio están en color.',
        },
        {
          pieza: 'detalle',
          texto:
            'Once edificios llevan la versión buena, con sus ventanas, y los demás, la basta. De 40 800 triángulos se pasa a 12 540.',
        },
        {
          pieza: 'instancias',
          texto: 'Un edificio y un árbol, cada uno en dos versiones, son cuatro llamadas.',
        },
        {
          pieza: 'gpu',
          texto: 'En la imagen salen 103 objetos. Cada fachada lleva el color que tiene en la maqueta.',
        },
      ],
    },
    {
      id: 'desde-el-aire',
      titulo: 'Desde un helicóptero',
      pasos: [
        { pieza: 'frustum', texto: 'Quedan 31 764. Desde arriba se ve casi toda la ciudad.' },
        {
          pieza: 'oclusion',
          texto: 'Aún se quitan muchos, y quedan 5655, pero para saberlo hay que hacer muchas más preguntas.',
        },
        { pieza: 'detalle', texto: 'Aquí está el ahorro. De 3 580 500 triángulos se pasa a 65 370.' },
        { pieza: 'instancias', texto: 'Todos usan la versión basta, y son dos llamadas.' },
      ],
    },
  ],
};

export default lamina;
