import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `if (std::shared_ptr<Particula> p = sigue.lock())
    std::printf("enfoca %g\\n", p->x);
else
    std::puts("ya no hay a quién seguir");
`;

const diseccion: Diseccion = {
  id: 'dis-weak-lock',
  titulo: 'Preguntar y quedarse con la respuesta',
  pregunta: '¿Por qué la partícula no puede morir entre el `if` y el `printf`?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Si todavía existe lo que sigues, sé uno de sus dueños mientras lo enfocas. Si no, di que no hay nadie.',
  tramos: {
    pregunta: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 49 }],
    'pregunta/debil': [{ linea: 1, columna: 36, lineaFinal: 1, columnaFinal: 41 }],
    'pregunta/lock': [{ linea: 1, columna: 42, lineaFinal: 1, columnaFinal: 48 }],
    'pregunta/dueno': [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 33 }],
    uso: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 38 }],
    'uso/miembro': [{ linea: 2, columna: 32, lineaFinal: 2, columnaFinal: 36 }],
    nadie: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 43 }],
  },
  piezas: [
    {
      id: 'pregunta',
      padre: null,
      nombre: 'La pregunta',
      categoria: 'norma',
      queEs: 'Un `if` que declara una variable y mira si es nula.',
      porQue: 'La variable existe en las dos ramas y se destruye al acabar.',
    },
    {
      id: 'pregunta/debil',
      padre: 'pregunta',
      nombre: 'El puntero débil',
      categoria: 'norma',
      queEs: 'Un `std::weak_ptr<Particula>`.',
      porQue: 'No tiene `*` ni `->`. No hay manera de usarlo sin preguntar antes.',
      termino: 'puntero-debil',
    },
    {
      id: 'pregunta/lock',
      padre: 'pregunta',
      nombre: '`lock`',
      categoria: 'norma',
      queEs: 'Da un `std::shared_ptr` a lo mismo, o uno vacío si ya no hay nada.',
      porQue: 'Mira si queda algún dueño y se apunta como otro, sin que nadie pueda meterse en medio.',
      sinElla:
        'Con `expired()` y un puntero aparte habría un hueco entre la pregunta y el uso, y otro hilo podría aprovecharlo.',
      cita: cpp23('§20.3.2.3.6, párr. 3'),
    },
    {
      id: 'pregunta/dueno',
      padre: 'pregunta',
      nombre: 'Un dueño por un momento',
      categoria: 'norma',
      queEs: 'Un `std::shared_ptr` más, que cuenta como los otros.',
      porQue: 'Mientras exista, la partícula no se puede destruir.',
      sinElla: 'El que devuelve `lock` se destruiría en el paréntesis, y la partícula podría irse con él.',
      termino: 'propiedad-compartida',
    },
    {
      id: 'uso',
      padre: null,
      nombre: 'Hay partícula',
      categoria: 'norma',
      queEs: 'La rama en la que `p` no es nulo.',
      porQue: 'Aquí se puede usar sin más comprobaciones.',
    },
    {
      id: 'uso/miembro',
      padre: 'uso',
      nombre: 'El uso',
      categoria: 'norma',
      queEs: 'Se llega a la partícula por `p`, y no por `sigue`.',
      porQue: '`p` es quien la mantiene viva.',
    },
    {
      id: 'nadie',
      padre: null,
      nombre: 'Ya no la hay',
      categoria: 'norma',
      queEs: 'La rama en la que `p` es nulo.',
      porQue: 'Hay que decidir qué se hace, y es lo que un puntero crudo no obligaba a pensar.',
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'pregunta/lock',
      hacia: 'pregunta/debil',
      explicacion: 'De un observador saca un dueño, si todavía es posible.',
    },
    {
      tipo: 'alimenta',
      desde: 'pregunta/lock',
      hacia: 'pregunta/dueno',
      explicacion: 'Lo que devuelve se guarda en `p`.',
    },
    {
      tipo: 'protege',
      desde: 'pregunta/dueno',
      hacia: 'uso/miembro',
      explicacion: 'La partícula no se muere mientras `p` exista.',
    },
    { tipo: 'controla', desde: 'pregunta', hacia: 'uso', explicacion: 'Si `p` no es nulo.' },
    { tipo: 'controla', desde: 'pregunta', hacia: 'nadie', explicacion: 'Si lo es.' },
    {
      tipo: 'necesita',
      desde: 'uso/miembro',
      hacia: 'pregunta/dueno',
      explicacion: 'Sin un dueño, nadie garantiza que siga ahí.',
    },
  ],
  recorridos: [
    {
      id: 'enfocar',
      titulo: 'Enfocar una partícula que puede no estar',
      pasos: [
        { pieza: 'pregunta/debil', texto: 'La cámara sabe a cuál seguía.' },
        { pieza: 'pregunta/lock', texto: '¿Queda algún dueño? Si lo hay, se apunta como otro.' },
        { pieza: 'pregunta/dueno', texto: 'Ahora la partícula tiene un dueño más.' },
        { pieza: 'uso/miembro', texto: 'Se lee dónde está.' },
        { pieza: 'nadie', texto: 'Y si no quedaba nadie, se hace otra cosa.' },
      ],
    },
  ],
  fuentes: [cpp23('§20.3.2.3.6, párr. 2 y 3')],
};

export default diseccion;
