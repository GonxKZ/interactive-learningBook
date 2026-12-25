import type { Lamina } from '#dominio/anatomia/lamina.ts';

const F = '15_pap_2010_catto_gjk_distance_algorithm_gdc';

const lamina: Lamina = {
  id: 'lam-gjk-paso-a-paso',
  titulo: 'Un triángulo, un rombo y la distancia entre los dos',
  pregunta: '¿Cómo se encuentra la distancia mirando cuatro esquinas de doce?',
  omite: [
    'Las formas no se tocan. Si se tocaran, el origen estaría dentro de la resta y no habría ninguna distancia que buscar.',
    'La resta aparece dibujada entera. El programa nunca la calcula, y solo conoce las cuatro esquinas que va pidiendo.',
    'En tres dimensiones se guardan hasta cuatro esquinas en lugar de tres, y las direcciones se calculan de otra manera.',
  ],
  fuentes: [{ recurso: F, lugar: 'pp. 94–129 y 141–159' }],
  piezas: [
    {
      id: 'triangulo',
      padre: null,
      nombre: 'El triángulo',
      categoria: 'ilustracion',
      queEs: 'Tiene las esquinas en (0, 0), (3, 0) y (1, 3).',
      porQue: 'Es una de las dos formas. Tiene que ser convexa.',
      sinElla: 'No habría dos cosas que comparar.',
      cabida: [{ cuantos: 3, de: 'esquinas' }],
    },
    {
      id: 'rombo',
      padre: null,
      nombre: 'El rombo',
      categoria: 'ilustracion',
      queEs: 'Tiene las esquinas en (4, 1), (5, 2), (4, 3) y (3, 2).',
      porQue: 'Es la otra. La esquina de la izquierda es la que va a quedar más cerca.',
      sinElla: 'No habría dos cosas que comparar.',
      cabida: [{ cuantos: 4, de: 'esquinas' }],
    },
    {
      id: 'resta',
      padre: null,
      nombre: 'La resta',
      ingles: 'Minkowski difference',
      categoria: 'ilustracion',
      queEs:
        'Todas las flechas que van de un punto del triángulo a uno del rombo, puestas desde el mismo origen.',
      porQue: 'Cambia la pregunta entre dos formas por otra entre una forma y un punto.',
      sinElla: 'Habría que buscar entre todas las parejas de esquinas y de lados.',
      cifras: [
        { nombre: 'Restas de esquinas', valor: '12', categoria: 'ilustracion' },
        {
          nombre: 'Esquinas que quedan por fuera',
          valor: '7',
          categoria: 'ilustracion',
          matiz: 'las otras cinco caen dentro',
        },
      ],
      cita: { recurso: F, lugar: 'pp. 141–155' },
    },
    {
      id: 'origen',
      padre: 'resta',
      nombre: 'El origen',
      categoria: 'ilustracion',
      queEs: 'La flecha de largo cero.',
      porQue: 'La distancia de la resta al origen es la distancia entre las dos formas.',
      sinElla: 'No se sabría desde dónde medir.',
      cita: { recurso: F, lugar: 'p. 155' },
    },
    {
      id: 'esquinas',
      padre: null,
      nombre: 'Las esquinas que se guardan',
      ingles: 'simplex',
      categoria: 'ilustracion',
      queEs: 'Una, dos o tres esquinas de la resta. En matemáticas se llama símplex.',
      porQue: 'Con ellas basta para acercarse. Cada vuelta entra una y salen las que ya no sirven.',
      sinElla: 'Habría que recordar toda la resta.',
      cifras: [
        {
          nombre: 'Esquinas que se han llegado a pedir',
          valor: '4',
          categoria: 'ilustracion',
          matiz: 'de las 12',
        },
      ],
      termino: 'algoritmo-gjk',
      cita: { recurso: F, lugar: 'pp. 87 y 92' },
    },
    {
      id: 'mas-proximo',
      padre: 'esquinas',
      nombre: 'El punto más próximo',
      categoria: 'ilustracion',
      queEs: 'El punto del segmento o del triángulo que está más cerca del origen.',
      porQue: 'Lo que mide su distancia al origen es la respuesta que se lleva hasta ahora.',
      sinElla: 'No se sabría hacia dónde mirar.',
      cita: { recurso: F, lugar: 'pp. 97 y 103' },
    },
    {
      id: 'distancias',
      padre: null,
      nombre: 'La distancia de cada vuelta',
      categoria: 'ilustracion',
      queEs: 'Lo que hay del origen al punto más próximo al acabar cada vuelta.',
      porQue: 'Baja siempre. Cuando la esquina que se pide ya no la baja, se ha acabado.',
      sinElla: 'No se sabría cuándo parar.',
      cifras: [
        {
          nombre: 'Distancia al origen',
          valor: '4,123; 1,94; 1,2 y 1,109',
          categoria: 'ilustracion',
          matiz: 'en las vueltas 1, 2, 3 y 4',
        },
      ],
      cita: { recurso: F, lugar: 'pp. 114–129' },
    },
    {
      id: 'direccion',
      padre: 'esquinas',
      nombre: 'La dirección',
      categoria: 'ilustracion',
      queEs: 'Va del punto más próximo hacia el origen.',
      porQue: 'Si hay algo de la resta más cerca del origen, está hacia ese lado.',
      sinElla: 'Se pedirían esquinas que no acercan.',
      cita: { recurso: F, lugar: 'pp. 98 y 104' },
    },
    {
      id: 'apoyo',
      padre: null,
      nombre: 'La esquina que se pide',
      ingles: 'support point',
      categoria: 'ilustracion',
      queEs:
        'La que más avanza en esa dirección. Es la última que toca una regla puesta de través y empujada hacia allí.',
      porQue:
        'Sale de restar la que más avanza en el rombo y la que menos avanza en el triángulo. La resta entera no hace falta.',
      sinElla: 'Habría que construir la resta y recorrerla.',
      cita: { recurso: F, lugar: 'pp. 99–101 y 156' },
    },
    {
      id: 'respuesta',
      padre: null,
      nombre: 'Los dos puntos',
      categoria: 'ilustracion',
      queEs: 'Uno en un lado del triángulo y otro en una esquina del rombo.',
      porQue: 'Con los pesos del punto más próximo se mezclan las esquinas originales.',
      sinElla: 'Se sabría la distancia, pero no entre qué puntos.',
      cifras: [
        { nombre: 'En el triángulo', valor: '(2,08, 1,38)', categoria: 'ilustracion' },
        { nombre: 'En el rombo', valor: '(3, 2)', categoria: 'ilustracion' },
        { nombre: 'Distancia', valor: '1,109', categoria: 'ilustracion' },
      ],
      cita: { recurso: F, lugar: 'p. 159' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'triangulo',
      hacia: 'resta',
      explicacion: 'Pone el principio de cada flecha.',
    },
    { tipo: 'alimenta', desde: 'rombo', hacia: 'resta', explicacion: 'Pone la punta de cada flecha.' },
    {
      tipo: 'alimenta',
      desde: 'esquinas',
      hacia: 'mas-proximo',
      explicacion: 'Es el punto de esa forma que está más cerca del origen.',
    },
    {
      tipo: 'alimenta',
      desde: 'mas-proximo',
      hacia: 'direccion',
      explicacion: 'Desde él se mira hacia el origen.',
    },
    {
      tipo: 'alimenta',
      desde: 'mas-proximo',
      hacia: 'distancias',
      explicacion: 'Cada vuelta deja la suya.',
    },
    {
      tipo: 'controla',
      desde: 'distancias',
      hacia: 'apoyo',
      explicacion: 'Cuando ya no baja, no se piden más.',
    },
    { tipo: 'describe', desde: 'origen', hacia: 'direccion', explicacion: 'Es adonde apunta.' },
    {
      tipo: 'controla',
      desde: 'direccion',
      hacia: 'apoyo',
      explicacion: 'Dice hacia dónde hay que buscar la esquina.',
    },
    {
      tipo: 'alimenta',
      desde: 'apoyo',
      hacia: 'esquinas',
      explicacion: 'La esquina nueva entra, si acerca.',
    },
    {
      tipo: 'traduce',
      desde: 'mas-proximo',
      hacia: 'respuesta',
      explicacion: 'Sus pesos, aplicados a las esquinas de cada forma, dan los dos puntos.',
    },
  ],
  recorridos: [
    {
      id: 'cuatro-vueltas',
      titulo: 'Las cuatro vueltas',
      pasos: [
        { pieza: 'triangulo', texto: 'Se empieza con la primera esquina de cada forma, (0, 0) y (4, 1).' },
        { pieza: 'mas-proximo', texto: 'Su resta es (4, 1), a 4,123 del origen.' },
        {
          pieza: 'apoyo',
          texto:
            'Se empuja la regla hacia el origen, y la última esquina que toca es (0, 2). Con las dos hay un segmento.',
        },
        { pieza: 'mas-proximo', texto: 'El punto más próximo del segmento está a 1,94.' },
        { pieza: 'apoyo', texto: 'Se vuelve a empujar desde ahí, y sale (3, −2). Ya hay un triángulo.' },
        {
          pieza: 'esquinas',
          texto: 'La primera, (4, 1), ya no hace falta y se tira. La distancia baja a 1,2.',
        },
        { pieza: 'apoyo', texto: 'La cuarta es (2, −1), y vuelve a haber un triángulo.' },
        {
          pieza: 'mas-proximo',
          texto:
            'Se tira (3, −2) y queda a 1,109. La regla ya está pegada a la resta y no avanza más, así que se ha acabado.',
        },
        {
          pieza: 'respuesta',
          texto: 'Es la distancia entre un lado del triángulo y la punta izquierda del rombo.',
        },
      ],
    },
  ],
};

export default lamina;
