import type { Lamina } from '#dominio/anatomia/lamina.ts';

const nygaard = (lugar: string) => ({
  recurso: '05-1978-nygaard-dahl-hopl1-development-of-simula',
  lugar,
});
const kay = (lugar: string) => ({ recurso: '05-1993-kay-hopl2-early-history-of-smalltalk', lugar });
const liskov = (lugar: string) => ({ recurso: '05-1992-liskov-hopl2-history-of-clu', lugar });
const PARNAS = {
  recurso: '05-1972-parnas-criteria-decomposing-systems-into-modules',
  lugar: 'pp. 1055 y 1056',
};
const AZUL = '05-1983-goldberg-robson-smalltalk80-blue-book';

const lamina: Lamina = {
  id: 'lam-tres-cunas-de-la-abstraccion',
  titulo: 'Oslo, Palo Alto y el MIT',
  pregunta: '¿Qué quería hacer cada uno, y qué recibió de los otros?',
  omite: [
    'Había más gente en lo mismo. En Carnegie-Mellon se diseñaba Alphard, muy parecido a CLU, y aquí solo sale por los iteradores.',
    'Después de Smalltalk-72 vinieron otros dos antes del de 1980, y la herencia llegó por el camino.',
    'C++, Java y Python toman cosas de más de una columna. Están en el mapa de los lenguajes.',
  ],
  fuentes: [nygaard('pp. 250 y 258 a 260'), kay('§I y §IV'), liskov('pp. 1 a 3, 7, 9, 13 y 16'), PARNAS],
  piezas: [
    {
      id: 'oslo',
      padre: null,
      nombre: 'Oslo',
      categoria: 'observacion',
      queEs: 'El Centro Noruego de Cálculo, donde trabajaban Nygaard y Dahl.',
      porQue: 'Querían imitar en un ordenador sistemas con colas, contando la vida de cada uno por separado.',
      cita: nygaard('§2.2, p. 249'),
    },
    {
      id: 'simula-1',
      padre: 'oslo',
      nombre: 'El proceso de Simula I',
      categoria: 'observacion',
      queEs:
        'Un bloque de ALGOL que se para y sigue, y que dura más que quien lo crea. Es de febrero de 1964.',
      porQue: 'Un camión sigue en la cola cuando el que lo ha creado ya está a otra cosa.',
      sinElla: 'No se habrían quitado de encima la pila de ALGOL, y sin eso no hay objetos.',
      cita: nygaard('§2.3.2, p. 250'),
    },
    {
      id: 'simula-67',
      padre: 'oslo',
      nombre: 'La clase con prefijo de Simula 67',
      categoria: 'observacion',
      queEs: 'Lo común se escribe en una clase, y su nombre se pone delante de las que lo usan.',
      porQue: 'La cola del peaje se escribe una vez y vale para camiones, autobuses y lo que venga.',
      sinElla: 'Habría que escribir la cola para cada clase de vehículo.',
      termino: 'herencia',
      cita: nygaard('§3.1, pp. 258 y 259'),
    },
    {
      id: 'virtual',
      padre: 'oslo',
      nombre: 'El procedimiento virtual',
      categoria: 'observacion',
      queEs: 'Un hueco en la clase que rellena cada subclase. Se añadió entre abril y mayo de 1967.',
      porQue: 'Lo común necesita llamar a algo que todavía no está escrito.',
      sinElla: 'La parte común no podría preguntarle a cada vehículo lo que paga.',
      cita: nygaard('§3.2, p. 260'),
    },
    {
      id: 'hoare',
      padre: null,
      nombre: 'Los registros de Hoare',
      ingles: 'record classes',
      categoria: 'observacion',
      queEs:
        'Una propuesta para ALGOL, con registros que tienen subclases y referencias que se comprueban al compilar.',
      porQue: 'Era el punto de partida natural para Oslo, aunque no servía tal cual.',
      cita: nygaard('§3.1, p. 258'),
    },
    {
      id: 'palo-alto',
      padre: null,
      nombre: 'Palo Alto',
      categoria: 'observacion',
      queEs:
        'El centro de investigación de Xerox, donde Alan Kay quería un ordenador para cada persona, también para los niños.',
      porQue:
        'Con tanta gente distinta delante, el programa tenía que poder cambiarse por dentro sin ser un experto.',
      cita: kay('«Introduction»'),
    },
    {
      id: 'mensaje',
      padre: 'palo-alto',
      nombre: 'El mensaje de Smalltalk',
      categoria: 'observacion',
      queEs:
        'Pide una operación sin decir cómo se hace. Lo decide el objeto que lo recibe, sea de la clase que sea.',
      porQue: 'Es la única manera de tratar con un objeto, y así puede cambiar por dentro.',
      sinElla: 'Alguien acabaría usando los datos directamente.',
      termino: 'metodo',
      cita: { recurso: AZUL, lugar: 'p. 6' },
    },
    {
      id: 'todo-objeto',
      padre: 'palo-alto',
      nombre: 'Todo es un objeto',
      categoria: 'observacion',
      queEs: 'También los números, las clases y los trozos de programa.',
      porQue: 'Con una sola regla, lo que añade quien programa se usa igual que lo que venía puesto.',
      cita: kay('§IV, «Smalltalk-72 Principles»'),
    },
    {
      id: 'parnas',
      padre: null,
      nombre: 'Los módulos de Parnas',
      categoria: 'observacion',
      queEs: 'Un módulo por cada decisión que pueda cambiar, para que los demás no la conozcan.',
      porQue:
        'Los programas se dividían según el orden en que pasan las cosas, y cualquier cambio los tocaba todos.',
      termino: 'interfaz',
      cita: PARNAS,
    },
    {
      id: 'mit',
      padre: null,
      nombre: 'El MIT',
      categoria: 'observacion',
      queEs: 'Barbara Liskov y su grupo, entre 1972 y 1977.',
      porQue: 'Se sabía que había que hacer módulos, y nadie explicaba cómo encontrarlos.',
      cita: liskov('p. 2'),
    },
    {
      id: 'cluster',
      padre: 'mit',
      nombre: 'El *cluster* de CLU',
      categoria: 'observacion',
      queEs:
        'Un tipo nuevo, con su representación y todas las operaciones que pueden tocarla en el mismo sitio.',
      porQue:
        'Buscar tipos es más fácil que buscar módulos, y al compilador se le puede pedir que lo vigile.',
      sinElla: 'Esconder la representación dependería de que todos se acordaran.',
      termino: 'tipo-abstracto-de-datos',
      cita: liskov('pp. 2 y 9'),
    },
    {
      id: 'where',
      padre: 'mit',
      nombre: 'La cláusula `where`',
      categoria: 'observacion',
      queEs: 'Las operaciones que tiene que tener el tipo que se da como parámetro.',
      porQue: 'Así se puede comprobar un conjunto de cualquier cosa antes de ejecutarlo.',
      sinElla:
        'Habría que mirar al ejecutar si dos elementos se pueden comparar. Fue lo primero que pensaron.',
      cita: liskov('p. 13'),
    },
    {
      id: 'iterador',
      padre: 'mit',
      nombre: 'El iterador',
      categoria: 'observacion',
      queEs: 'Una operación que va dando los elementos de uno en uno a un `for`.',
      porQue: 'Sin ver la representación no se sabe cómo recorrerla.',
      sinElla: 'Habría que copiar todos los elementos en un array para poder mirarlos.',
      cita: liskov('p. 16'),
    },
    {
      id: 'alphard',
      padre: null,
      nombre: 'Los generadores de Alphard',
      categoria: 'observacion',
      queEs: 'Otra manera de recorrer una colección, con varias operaciones en vez de una.',
      porQue: 'El grupo de Liskov los vio en una visita en el verano de 1975.',
      cita: liskov('p. 16'),
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'simula-1',
      hacia: 'simula-67',
      explicacion: 'Se le quita el tiempo simulado y queda el objeto.',
    },
    {
      tipo: 'alimenta',
      desde: 'hoare',
      hacia: 'simula-67',
      explicacion: 'De aquí salen las subclases y la palabra.',
    },
    {
      tipo: 'necesita',
      desde: 'simula-67',
      hacia: 'virtual',
      explicacion: 'Para que lo común pueda llamar a lo propio de cada uno.',
    },
    {
      tipo: 'alimenta',
      desde: 'simula-1',
      hacia: 'mensaje',
      explicacion: 'Kay leyó su compilador en 1966, en un pasillo.',
    },
    {
      tipo: 'necesita',
      desde: 'todo-objeto',
      hacia: 'mensaje',
      explicacion: 'Si todo es un objeto, todo se hace pidiendo.',
    },
    {
      tipo: 'alimenta',
      desde: 'parnas',
      hacia: 'cluster',
      explicacion: 'De las dos ideas, módulos y tipos, sale una.',
    },
    {
      tipo: 'precede',
      desde: 'simula-67',
      hacia: 'cluster',
      explicacion: 'Era lo más parecido que había. No escondía nada y tenía herencia, que no querían.',
    },
    {
      tipo: 'necesita',
      desde: 'cluster',
      hacia: 'iterador',
      explicacion: 'Lo que se esconde hay que poder recorrerlo.',
    },
    {
      tipo: 'necesita',
      desde: 'cluster',
      hacia: 'where',
      explicacion: 'Para que un tipo nuevo pueda tener parámetros, como los arrays.',
    },
    {
      tipo: 'alimenta',
      desde: 'alphard',
      hacia: 'iterador',
      explicacion: 'Lo simplificaron en el avión de vuelta.',
    },
  ],
  recorridos: [
    {
      id: 'del-proceso-al-mensaje',
      titulo: 'De la cola del peaje al mensaje',
      pasos: [
        { pieza: 'oslo', texto: 'Hay que imitar una cola.' },
        { pieza: 'simula-1', texto: 'Cada vehículo es un bloque que no se borra.' },
        { pieza: 'hoare', texto: 'Mientras tanto, alguien propone registros con subclases.' },
        { pieza: 'simula-67', texto: 'Lo común se pega delante. Ya hay clases, objetos y herencia.' },
        { pieza: 'virtual', texto: 'Con prisas, se añade el hueco que rellena cada subclase.' },
        {
          pieza: 'mensaje',
          texto: 'En Palo Alto, todas las llamadas son así, y no queda otra manera de tratar con nadie.',
        },
      ],
    },
    {
      id: 'del-modulo-al-tipo',
      titulo: 'Del módulo al tipo',
      pasos: [
        { pieza: 'parnas', texto: 'Cada módulo esconde una decisión.' },
        { pieza: 'mit', texto: 'Falta saber cómo encontrar esos módulos.' },
        { pieza: 'cluster', texto: 'Muchos eran tipos de datos. Se le pide al lenguaje que lo entienda.' },
        { pieza: 'iterador', texto: 'Lo que no se ve hay que poder recorrerlo.' },
        { pieza: 'where', texto: 'Y si el tipo tiene un parámetro, hay que decir qué se le exige.' },
      ],
    },
  ],
};

export default lamina;
