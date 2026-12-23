import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `while (!cola.empty()) {
    const Esquina v = cola.top().second;
    cola.pop();
    if (cerrada[v]) continue;
    cerrada[v] = true;
    if (v == destino) break;
    ciudad.calles(v, [&](Esquina w, std::uint32_t segundos) {
        if (lejos[v] + segundos >= lejos[w]) return;
        lejos[w] = lejos[v] + segundos;
        cola.emplace(lejos[w] + falta(w), w);
    });
}
`;

const diseccion: Diseccion = {
  id: 'dis-buscar-con-una-pista',
  titulo: 'Dijkstra y A\\* en doce líneas',
  pregunta: '¿Dónde está la diferencia entre los dos programas del principio?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Mientras quede algo en la cola, saca la esquina con la suma más pequeña. Si no estaba cerrada la cierra, y mira si por ella se llega antes a las de al lado.',
  fuentes: [
    {
      recurso: 'mehlhorn-sanders-2007-toolbox',
      lugar: 'pp. 207 a 209',
    },
  ],
  tramos: {
    bucle: [
      {
        linea: 1,
        columna: 1,
        lineaFinal: 12,
        columnaFinal: 2,
      },
    ],
    'bucle/sacar': [
      {
        linea: 2,
        columna: 23,
        lineaFinal: 2,
        columnaFinal: 40,
      },
    ],
    'bucle/repetida': [
      {
        linea: 4,
        columna: 5,
        lineaFinal: 4,
        columnaFinal: 30,
      },
    ],
    'bucle/cerrar': [
      {
        linea: 5,
        columna: 5,
        lineaFinal: 5,
        columnaFinal: 22,
      },
    ],
    'bucle/parar': [
      {
        linea: 6,
        columna: 5,
        lineaFinal: 6,
        columnaFinal: 29,
      },
    ],
    'bucle/calles': [
      {
        linea: 7,
        columna: 5,
        lineaFinal: 11,
        columnaFinal: 7,
      },
    ],
    'bucle/calles/mejora': [
      {
        linea: 8,
        columna: 13,
        lineaFinal: 8,
        columnaFinal: 44,
      },
    ],
    'bucle/calles/apuntar': [
      {
        linea: 9,
        columna: 9,
        lineaFinal: 9,
        columnaFinal: 39,
      },
    ],
    'bucle/calles/meter': [
      {
        linea: 10,
        columna: 9,
        lineaFinal: 10,
        columnaFinal: 45,
      },
    ],
    'bucle/calles/meter/falta': [
      {
        linea: 10,
        columna: 33,
        lineaFinal: 10,
        columnaFinal: 41,
      },
    ],
  },
  piezas: [
    {
      id: 'bucle',
      padre: null,
      nombre: 'Hasta llegar',
      categoria: 'ilustracion',
      queEs: 'Una vuelta por cada cosa que sale de la cola.',
      porQue: 'Si se vacía sin haber pasado por el destino, es que no se puede llegar.',
    },
    {
      id: 'bucle/sacar',
      padre: 'bucle',
      nombre: 'La siguiente',
      categoria: 'ilustracion',
      queEs: 'La esquina con el número más pequeño.',
      porQue: 'En Dijkstra ese número es lo que se ha tardado en llegar. En A\\*, eso más lo que falta.',
      termino: 'cola-de-prioridad',
    },
    {
      id: 'bucle/repetida',
      padre: 'bucle',
      nombre: 'Las que ya no valen',
      categoria: 'ilustracion',
      queEs: 'Una esquina puede estar varias veces en la cola, con números distintos.',
      porQue:
        'La primera que sale es la buena. Con `std::priority_queue` es más fácil dejar las otras dentro que buscarlas.',
      sinElla: 'Se volverían a mirar sus calles. El resultado sería el mismo y se tardaría más.',
    },
    {
      id: 'bucle/cerrar',
      padre: 'bucle',
      nombre: 'Cerrarla',
      categoria: 'ilustracion',
      queEs: 'Desde aquí su distancia no cambia.',
      porQue: 'Es lo que garantiza que no haya costes negativos.',
      termino: 'algoritmo-de-dijkstra',
    },
    {
      id: 'bucle/parar',
      padre: 'bucle',
      nombre: 'Ya está',
      categoria: 'ilustracion',
      queEs: 'El destino se acaba de cerrar.',
      porQue: 'No basta con haberlo visto. Mientras esté en la cola puede aparecer algo mejor.',
      cita: {
        recurso: 'mehlhorn-sanders-2007-toolbox',
        lugar: 'p. 207',
      },
      sinElla: 'Se recorrería la ciudad entera.',
    },
    {
      id: 'bucle/calles',
      padre: 'bucle',
      nombre: 'Las de al lado',
      categoria: 'ilustracion',
      queEs: 'Una vuelta por cada calle que sale de aquí.',
      porQue: 'Son cuatro, o menos en el borde.',
    },
    {
      id: 'bucle/calles/mejora',
      padre: 'bucle/calles',
      nombre: '¿Por aquí se tarda menos?',
      categoria: 'ilustracion',
      queEs: 'Compara el camino que pasa por aquí con el mejor que se tenía.',
      porQue: 'La mayoría de las veces la respuesta es que no.',
      termino: 'relajacion',
    },
    {
      id: 'bucle/calles/apuntar',
      padre: 'bucle/calles',
      nombre: 'Apuntarlo',
      categoria: 'ilustracion',
      queEs: 'Se queda con el nuevo.',
      porQue: 'El anterior sigue dentro de la cola, y se tirará cuando salga.',
    },
    {
      id: 'bucle/calles/meter',
      padre: 'bucle/calles',
      nombre: 'A la cola',
      categoria: 'ilustracion',
      queEs: 'Entra con su número.',
      porQue: 'Aquí se decide cuándo le tocará.',
    },
    {
      id: 'bucle/calles/meter/falta',
      padre: 'bucle/calles/meter',
      nombre: 'La pista',
      categoria: 'ilustracion',
      queEs: 'Lo que falta desde esa esquina, sin pasarse nunca.',
      porQue: 'Es la única diferencia. Dijkstra es esto con un cero.',
      termino: 'busqueda-a-estrella',
      cita: {
        recurso: 'mehlhorn-sanders-2007-toolbox',
        lugar: 'p. 209',
      },
      sinElla: 'Queda Dijkstra.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'bucle/sacar',
      hacia: 'bucle',
      explicacion: 'Cada vuelta empieza con la que sale.',
    },
    {
      tipo: 'precede',
      desde: 'bucle/repetida',
      hacia: 'bucle/cerrar',
      explicacion: 'Las repetidas no pasan de aquí.',
    },
    {
      tipo: 'controla',
      desde: 'bucle/parar',
      hacia: 'bucle',
      explicacion: 'Es la salida normal.',
    },
    {
      tipo: 'controla',
      desde: 'bucle/calles/mejora',
      hacia: 'bucle/calles/apuntar',
      explicacion: 'Solo si se mejora.',
    },
    {
      tipo: 'alimenta',
      desde: 'bucle/calles/apuntar',
      hacia: 'bucle/calles/meter',
      explicacion: 'El número nuevo es el que entra en la cola.',
    },
    {
      tipo: 'alimenta',
      desde: 'bucle/calles/meter/falta',
      hacia: 'bucle/sacar',
      explicacion: 'De la pista depende cuál sale antes.',
    },
  ],
  recorridos: [
    {
      id: 'una-esquina',
      titulo: 'Lo que le pasa a una esquina',
      pasos: [
        {
          pieza: 'bucle/calles/mejora',
          texto: 'Se la ve por primera vez. Cualquier cosa es mejor que nada.',
        },
        {
          pieza: 'bucle/calles/meter',
          texto: 'Entra en la cola. Aún no está cerrada.',
        },
        {
          pieza: 'bucle/calles/apuntar',
          texto: 'Puede que desde otra esquina se llegue antes, y entonces entra otra vez.',
        },
        {
          pieza: 'bucle/sacar',
          texto: 'Le toca salir con el mejor de sus números.',
        },
        {
          pieza: 'bucle/cerrar',
          texto: 'Y ya no se la vuelve a tocar.',
        },
      ],
    },
  ],
};

export default diseccion;
