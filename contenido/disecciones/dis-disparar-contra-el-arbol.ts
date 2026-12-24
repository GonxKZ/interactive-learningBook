import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CATTO = '15_pap_2019_catto_dynamic_bounding_volume_hierarchies_gdc';

const texto = `std::vector<int> pila{arbol.raiz};
while (!pila.empty()) {
    const Nodo& n = arbol.nodos[pila.back()];
    pila.pop_back();
    if (!toca(rayo, n.caja)) continue;
    if (n.esHoja) {
        mirarLaForma(rayo, n.objeto);
    } else {
        pila.push_back(n.hijo1);
        pila.push_back(n.hijo2);
    }
}
`;

const diseccion: Diseccion = {
  id: 'dis-disparar-contra-el-arbol',
  titulo: 'Un disparo que baja por el árbol',
  pregunta: '¿Cómo se recorre un árbol sin que la función se llame a sí misma, y dónde se ahorra?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Apunta la raíz. Mientras quede algo apuntado, coge lo último. Si el rayo no toca su caja, olvídate de él y de todo lo que cuelga. Si la toca y es una cosa, mira su forma. Si es un grupo, apunta sus dos hijos.',
  tramos: {
    pila: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 35 }],
    quedan: [{ linea: 2, columna: 8, lineaFinal: 2, columnaFinal: 21 }],
    coger: [{ linea: 3, columna: 5, lineaFinal: 4, columnaFinal: 21 }],
    'coger/nodo': [{ linea: 3, columna: 21, lineaFinal: 3, columnaFinal: 45 }],
    descarte: [{ linea: 5, columna: 5, lineaFinal: 5, columnaFinal: 39 }],
    'descarte/prueba': [{ linea: 5, columna: 10, lineaFinal: 5, columnaFinal: 28 }],
    hoja: [{ linea: 6, columna: 5, lineaFinal: 7, columnaFinal: 38 }],
    hijos: [{ linea: 8, columna: 5, lineaFinal: 11, columnaFinal: 6 }],
    'hijos/ultimo': [{ linea: 10, columna: 9, lineaFinal: 10, columnaFinal: 33 }],
  },
  piezas: [
    {
      id: 'pila',
      padre: null,
      nombre: 'Lo que falta por mirar',
      categoria: 'ilustracion',
      queEs: 'Una lista de números de nodo. Se añade y se quita por el final.',
      porQue:
        'Al bajar por un hijo hay que acordarse del otro. Una función que se llamase a sí misma lo guardaría en la pila del programa, con una dirección de vuelta y unos cuantos registros por nivel. Aquí son 4 bytes.',
      detalle: [
        'En cada nivel se quita un nodo y se ponen dos, así que nunca crece más de uno por nivel. Con 22 niveles caben los pendientes en 23 enteros.',
      ],
      sinElla: 'Al llegar a una hoja no se sabría por dónde seguir.',
      cita: { recurso: CATTO, lugar: 'p. 20' },
    },
    {
      id: 'quedan',
      padre: null,
      nombre: 'Hasta que no quede nada',
      categoria: 'ilustracion',
      queEs: 'El recorrido acaba cuando ya no hay nodos pendientes.',
      porQue:
        'Para saber si hay algo en medio se puede parar en la primera cosa que se toque. Para saber cuál es la más próxima hay que seguir.',
    },
    {
      id: 'coger',
      padre: null,
      nombre: 'Coger el último',
      categoria: 'ilustracion',
      queEs: 'Lee el nodo y lo quita de los pendientes.',
      porQue: 'Cogiendo siempre el último se baja hasta el fondo de una rama antes de pasar a otra.',
      cita: { recurso: CATTO, lugar: 'p. 20' },
    },
    {
      id: 'coger/nodo',
      padre: 'coger',
      nombre: 'Un número, y no un puntero',
      categoria: 'ilustracion',
      queEs: 'La posición del nodo en el array.',
      porQue: 'Ocupa la mitad que un puntero, y sigue valiendo si el array se copia a otro sitio.',
      detalle: [
        'Aquí se trae el nodo de memoria, y es lo más lento de toda la vuelta si no está en la caché.',
      ],
      cita: { recurso: CATTO, lugar: 'p. 19' },
    },
    {
      id: 'descarte',
      padre: null,
      nombre: 'Lo que se ahorra',
      categoria: 'ilustracion',
      queEs: 'Si el rayo no toca la caja, se pasa al siguiente pendiente.',
      porQue:
        'Los hijos están dentro de esta caja, así que tampoco los toca. No se apuntan, y nadie llega a mirarlos.',
      sinElla: 'Se mirarían los 17 999 nodos del barrio en lugar de 64.',
      termino: 'jerarquia-de-volumenes-envolventes',
      cita: { recurso: CATTO, lugar: 'pp. 16 y 20' },
    },
    {
      id: 'descarte/prueba',
      padre: 'descarte',
      nombre: 'La prueba barata',
      categoria: 'ilustracion',
      queEs: 'Dice si el rayo pasa por la caja. No calcula dónde.',
      porQue: 'Es más sencilla que chocar con una forma, porque no hacen falta ni el punto ni la normal.',
      termino: 'caja-envolvente-alineada',
      cita: { recurso: CATTO, lugar: 'p. 14' },
    },
    {
      id: 'hoja',
      padre: null,
      nombre: 'Una cosa del juego',
      categoria: 'ilustracion',
      queEs: 'Si el nodo es una hoja, se prueba el rayo con la forma de verdad.',
      porQue:
        'El número `objeto` enlaza el árbol con el resto del juego. El árbol no sabe si es un banco o un coche.',
      sinElla: 'Se sabría que el rayo pasa cerca de algo, y no si le da.',
      termino: 'fase-estrecha',
      cita: { recurso: CATTO, lugar: 'pp. 19 y 20' },
    },
    {
      id: 'hijos',
      padre: null,
      nombre: 'Un grupo',
      categoria: 'ilustracion',
      queEs: 'Si no es una hoja, se apuntan sus dos hijos.',
      porQue: 'Las cajas de los hermanos pueden solaparse, y el rayo puede tocar las dos.',
      cita: { recurso: CATTO, lugar: 'p. 20' },
    },
    {
      id: 'hijos/ultimo',
      padre: 'hijos',
      nombre: 'El que se mira antes',
      categoria: 'ilustracion',
      queEs: 'El segundo se apunta el último, y es el primero en salir.',
      porQue:
        'Si se busca lo primero que se cruza el rayo, conviene apuntar en último lugar el hijo que está más cerca. Lo que se encuentre acorta el rayo, y el otro se puede descartar.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'pila', hacia: 'coger', explicacion: 'De ella sale el nodo que toca mirar.' },
    {
      tipo: 'controla',
      desde: 'quedan',
      hacia: 'coger',
      explicacion: 'Solo se coge un nodo si queda alguno.',
    },
    {
      tipo: 'apunta',
      desde: 'coger/nodo',
      hacia: 'descarte/prueba',
      explicacion: 'El nodo que se ha leído trae la caja que se va a probar.',
    },
    {
      tipo: 'controla',
      desde: 'descarte',
      hacia: 'hijos',
      explicacion: 'Si la caja no se toca, los hijos no llegan a apuntarse.',
    },
    {
      tipo: 'controla',
      desde: 'descarte',
      hacia: 'hoja',
      explicacion: 'Una cosa cuya caja no se toca no se mira.',
    },
    {
      tipo: 'alimenta',
      desde: 'hijos',
      hacia: 'pila',
      explicacion: 'Se añaden dos por cada uno que se quita.',
    },
    {
      tipo: 'precede',
      desde: 'hijos/ultimo',
      hacia: 'coger',
      explicacion: 'Lo último que se apunta es lo primero que se coge en la vuelta siguiente.',
    },
  ],
  recorridos: [
    {
      id: 'una-rama-que-se-cae',
      titulo: 'La raíz de la plaza y sus dos hijos',
      pasos: [
        { pieza: 'pila', texto: 'Solo está la raíz, el nodo 14.' },
        { pieza: 'descarte/prueba', texto: 'El rayo toca la caja de la plaza.' },
        { pieza: 'hijos', texto: 'Se apuntan el 6 y el 18.' },
        { pieza: 'coger', texto: 'Sale el 18, que se apuntó el último.' },
        {
          pieza: 'descarte',
          texto: 'El rayo no lo toca. Los coches, el quiosco y la papelera desaparecen de golpe.',
        },
        { pieza: 'coger', texto: 'Sale el 6, y se sigue por ahí.' },
      ],
    },
  ],
  fuentes: [{ recurso: CATTO, lugar: 'pp. 16–20' }],
};

export default diseccion;
