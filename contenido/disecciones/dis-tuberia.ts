import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `auto cuadrados = v | std::views::filter(par)
                   | std::views::transform(cuadrado);
`;

const diseccion: Diseccion = {
  id: 'dis-tuberia',
  titulo: 'Una tubería de dos pasos',
  pregunta: '¿Qué se ha calculado al acabar esta línea?',
  gramatica: 'cpp',
  texto,
  seLee: 'Cuadrados es una vista de los pares de v, cada uno elevado al cuadrado.',
  tramos: {
    nombre: [{ linea: 1, columna: 6, lineaFinal: 1, columnaFinal: 15 }],
    origen: [{ linea: 1, columna: 18, lineaFinal: 1, columnaFinal: 19 }],
    filtro: [{ linea: 1, columna: 22, lineaFinal: 1, columnaFinal: 45 }],
    barra: [{ linea: 2, columna: 20, lineaFinal: 2, columnaFinal: 21 }],
    cambio: [{ linea: 2, columna: 22, lineaFinal: 2, columnaFinal: 53 }],
  },
  piezas: [
    {
      id: 'nombre',
      padre: null,
      nombre: '`cuadrados`',
      categoria: 'ilustracion',
      queEs: 'Una vista.',
      porQue: 'Es un objeto de unos pocos bytes. No contiene ningún cuadrado.',
      detalle: ['Con `auto` no hay que escribir su tipo, que es largo.'],
      termino: 'vista',
    },
    {
      id: 'origen',
      padre: null,
      nombre: '`v`',
      categoria: 'ilustracion',
      queEs: 'El rango de donde salen los datos.',
      porQue: 'La vista guarda su dirección, y no una copia.',
      sinElla: 'Si `v` se destruye, la vista se queda apuntando a nada.',
      termino: 'rango',
    },
    {
      id: 'filtro',
      padre: null,
      nombre: '`std::views::filter(par)`',
      categoria: 'norma',
      queEs: 'Un adaptador que se queda con los que cumplen la condición.',
      porQue: 'Le falta el rango. Lo recibe de la barra que tiene delante.',
      detalle: ['Se puede guardar en una variable y usar con otros rangos.'],
      termino: 'adaptador-de-rango',
      cita: { recurso: CPP23, lugar: '§26.7.8.1' },
    },
    {
      id: 'barra',
      padre: null,
      nombre: '`|`',
      categoria: 'norma',
      queEs: 'Le da al adaptador de la derecha lo que hay a la izquierda.',
      porQue: '`v | f` es lo mismo que `f(v)`. Escrito así se lee en el orden en que pasan las cosas.',
      sinElla: 'Habría que escribirlo de dentro afuera, `transform(filter(v, par), cuadrado)`.',
      detalle: ['Entre números es el «o» bit a bit. Aquí está sobrecargado.'],
      cita: { recurso: CPP23, lugar: '§26.7.2, párr. 1' },
    },
    {
      id: 'cambio',
      padre: null,
      nombre: '`std::views::transform(cuadrado)`',
      categoria: 'norma',
      queEs: 'Un adaptador que aplica una función a cada elemento.',
      porQue: 'Se la aplica al leerlo, y otra vez si se lee otra vez.',
      termino: 'adaptador-de-rango',
      cita: { recurso: CPP23, lugar: '§26.7.9.1' },
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'origen', hacia: 'filtro', explicacion: 'Es el rango que le falta.' },
    {
      tipo: 'alimenta',
      desde: 'filtro',
      hacia: 'cambio',
      explicacion: 'Le llega la vista de los pares, y no `v`.',
    },
    { tipo: 'controla', desde: 'barra', hacia: 'cambio', explicacion: 'Lo llama con lo de la izquierda.' },
    {
      tipo: 'alimenta',
      desde: 'cambio',
      hacia: 'nombre',
      explicacion: 'Es la vista de fuera, con la otra dentro.',
    },
  ],
  recorridos: [
    {
      id: 'al-recorrerla',
      titulo: 'Cuando alguien pide el primero',
      pasos: [
        { pieza: 'cambio', texto: 'Le piden un cuadrado, y para darlo necesita un número.' },
        { pieza: 'filtro', texto: 'Se lo pide al filtro, que tiene que encontrar un par.' },
        { pieza: 'origen', texto: 'El filtro va leyendo de `v` hasta que da con uno.' },
        { pieza: 'cambio', texto: 'Lo eleva al cuadrado y lo entrega. No se ha tocado nada más.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§26.7.1 y §26.7.2' }],
};

export default diseccion;
