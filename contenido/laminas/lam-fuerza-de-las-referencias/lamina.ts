import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const alcance: Cita = { recurso: '09-2026-java-lang-ref-package-javadoc', lugar: '«Reachability»' };
const avisos: Cita = { recurso: '09-2026-java-lang-ref-package-javadoc', lugar: '«Notification»' };
const clases: Cita = {
  recurso: '09-2026-java-lang-ref-package-javadoc',
  lugar: '«Classes and Interfaces»',
};
const reloj: Cita = {
  recurso: '09-2026-hotspot-gc-tuning-guide-se25',
  lugar: 'cap. 10, «Soft References», PDF p. 59',
};
const encargos: Cita = {
  recurso: '09-2022-jep-421-deprecate-finalization',
  lugar: '«Alternative techniques»',
};

const ultimoUso: Cita = {
  recurso: '09-2020-shipilev-quark-08-local-var-reachability',
  lugar: '«Observations»',
};

/** En el orden en que se leen. */
const piezas: readonly Pieza[] = [
  {
    id: 'flechas',
    padre: null,
    nombre: 'Cuatro maneras de apuntar',
    categoria: 'norma',
    queEs: 'La misma foto, a la que se llega por cuatro sitios distintos.',
    porQue: 'El recolector mira por qué clase de flecha se llega, y según eso se la lleva o la deja.',
    cita: alcance,
  },
  {
    id: 'foto',
    padre: null,
    nombre: 'La foto',
    categoria: 'ilustracion',
    queEs: 'Un objeto de un megabyte.',
    porQue: 'Se queda o se va según el mejor de los caminos que llevan a ella.',
    cita: alcance,
  },
  {
    id: 'recolector',
    padre: null,
    nombre: 'El recolector',
    categoria: 'implementacion',
    queEs: 'Mira hasta dónde llegan los cables y después decide sobre las gomas, los hilos y las fantasmas.',
    porQue: 'Es el único que corta una referencia sin que se lo pida el programa.',
    cita: alcance,
  },
  {
    id: 'fuerte',
    padre: 'flechas',
    nombre: 'Fuerte',
    categoria: 'norma',
    queEs: 'Una variable o un campo corrientes.',
    porQue: 'Mientras haya un camino hecho solo con flechas de estas, la foto se queda.',
    cita: alcance,
  },
  {
    id: 'memoria',
    padre: null,
    nombre: 'La memoria libre',
    categoria: 'implementacion',
    queEs: 'Lo que falta para llenar el montón, que aquí es de 256 MiB.',
    porQue: 'De ella depende cuánto aguanta una referencia blanda.',
    cita: reloj,
  },
  {
    id: 'blanda',
    padre: 'flechas',
    nombre: 'Blanda',
    categoria: 'norma',
    queEs: 'Un `SoftReference`. Se borra cuando falta memoria.',
    porQue:
      'Permite guardar algo que se puede volver a calcular y perderlo si el sitio hace falta para otra cosa.',
    cita: clases,
  },
  {
    id: 'debil',
    padre: 'flechas',
    nombre: 'Débil',
    categoria: 'norma',
    queEs:
      'Un `WeakReference`. Se borra en cuanto el recolector mira la foto y no encuentra un camino mejor.',
    porQue: 'Permite saber algo de un objeto sin ser quien lo mantiene.',
    cita: alcance,
  },
  {
    id: 'fantasma',
    padre: 'flechas',
    nombre: 'Fantasma',
    categoria: 'norma',
    queEs: 'Un `PhantomReference`. `get()` devuelve `null` desde el primer momento.',
    porQue: 'Sirve para enterarse de que la foto se ha ido sin poder impedirlo.',
    cita: alcance,
  },
  {
    id: 'cola',
    padre: null,
    nombre: 'La cola',
    categoria: 'implementacion',
    queEs: 'Una lista en la que el recolector deja las referencias que acaba de borrar.',
    porQue: 'El programa la mira cuando le viene bien, y así se entera sin que nadie lo interrumpa.',
    sinElla: 'Habría que preguntar a cada referencia, una por una, si sigue dando su objeto.',
    cita: avisos,
  },
  {
    id: 'cleaner',
    padre: null,
    nombre: 'El hilo del `Cleaner`',
    categoria: 'implementacion',
    queEs: 'Espera en la cola y ejecuta la acción que se registró con cada objeto.',
    porQue: 'Cierra el archivo cuando la foto ya no está. No la recibe, y no puede devolverla a la vida.',
    cita: encargos,
  },
];

const lamina: Lamina = {
  id: 'lam-fuerza-de-las-referencias',
  titulo: 'Qué sujeta cada referencia',
  pregunta: 'Si se corta la flecha fuerte, ¿cuándo se va la foto con cada una de las otras tres?',
  omite: [
    'Las listas en las que el recolector va apartando las referencias que encuentra mientras marca.',
    'Todo lo que hay en el montón además de la foto.',
  ],
  fuentes: [alcance, avisos, clases, reloj, encargos, ultimoUso],
  piezas,
  relaciones: [
    { tipo: 'protege', desde: 'fuerte', hacia: 'foto', explicacion: 'El recolector no puede llevársela.' },
    {
      tipo: 'protege',
      desde: 'blanda',
      hacia: 'foto',
      explicacion: 'Solo mientras haya memoria.',
    },
    {
      tipo: 'controla',
      desde: 'memoria',
      hacia: 'blanda',
      explicacion: 'Cuanto menos sitio queda libre, menos aguanta.',
    },
    {
      tipo: 'espera',
      desde: 'recolector',
      hacia: 'memoria',
      explicacion: 'Se pone a trabajar cuando queda poco sitio.',
    },
    {
      tipo: 'apunta',
      desde: 'debil',
      hacia: 'foto',
      explicacion: 'La da mientras exista, y no hace nada para que exista.',
    },
    {
      tipo: 'apunta',
      desde: 'fantasma',
      hacia: 'foto',
      explicacion: 'El recolector sabe a cuál. El programa no puede pedírsela.',
    },
    {
      tipo: 'alimenta',
      desde: 'recolector',
      hacia: 'cola',
      explicacion: 'Deja en ella cada referencia que corta, si se creó con una cola.',
    },
    {
      tipo: 'necesita',
      desde: 'cleaner',
      hacia: 'cola',
      explicacion: 'De ella saca qué objeto se ha ido y qué acción le toca.',
    },
  ],
  recorridos: [
    {
      id: 'de-mas-a-menos',
      titulo: 'De la que más sujeta a la que menos',
      pasos: [
        { pieza: 'fuerte', texto: 'Con el cable puesto, la foto está segura.' },
        { pieza: 'blanda', texto: 'Se corta. La foto baja un poco y se queda colgando de la goma.' },
        {
          pieza: 'debil',
          texto: 'El montón se llena y la goma se suelta. El hilo no aguanta nada, y la foto cae.',
        },
        { pieza: 'fantasma', texto: 'Las otras tres dicen ya `null`. Esta se entera la última.' },
        { pieza: 'cola', texto: 'El recolector la deja aquí. El archivo sigue abierto.' },
        { pieza: 'cleaner', texto: 'Su hilo la saca de la cola y cierra el archivo.' },
      ],
    },
    {
      id: 'llena-con-el-cable',
      titulo: 'Si se llena con el cable puesto',
      pasos: [
        { pieza: 'recolector', texto: 'Pasa con sitio de sobra, encuentra el cable y no se lleva nada.' },
        { pieza: 'memoria', texto: 'El programa sigue pidiendo memoria hasta que no queda.' },
        {
          pieza: 'fuerte',
          texto:
            'Vuelve a pasar y la foto sigue sujeta, así que tampoco suelta la goma ni el hilo. El programa se para con un `OutOfMemoryError`.',
        },
      ],
    },
    {
      id: 'sobra-sitio',
      titulo: 'Sin el cable y con sitio de sobra',
      pasos: [
        { pieza: 'fuerte', texto: 'El programa suelta el cable, y la foto se queda colgando de la goma.' },
        { pieza: 'recolector', texto: 'Pasa. Con 192 MiB libres no tiene por qué soltarla.' },
        {
          pieza: 'blanda',
          texto: 'Sigue dando la foto. La débil también, aunque no haya hecho nada por ella.',
        },
      ],
    },
    {
      id: 'falta-sitio',
      titulo: 'Sin el cable y con el montón lleno',
      pasos: [
        { pieza: 'memoria', texto: 'No queda sitio y el programa pide más.' },
        { pieza: 'blanda', texto: 'El recolector suelta la goma, la foto cae y las dos dicen `null`.' },
        { pieza: 'recolector', texto: 'Se la lleva, y con ella todo lo demás que sobraba.' },
      ],
    },
    {
      id: 'un-album',
      titulo: 'Con un álbum en medio',
      pasos: [
        { pieza: 'blanda', texto: 'La goma sujeta un álbum, y del álbum a la foto va un cable.' },
        { pieza: 'recolector', texto: 'Pasa con sitio de sobra. El álbum se queda, y la foto con él.' },
        {
          pieza: 'foto',
          texto: 'Se llena el montón y se suelta la goma. El cable estaba entero, pero era del álbum.',
        },
      ],
    },
    {
      id: 'todavia-la-da',
      titulo: 'Pedírsela a la débil a tiempo',
      pasos: [
        { pieza: 'debil', texto: 'Solo queda el hilo. El recolector no ha pasado y la foto sigue ahí.' },
        {
          pieza: 'fuerte',
          texto: 'El programa la pide y se la guarda en una variable. Vuelve a haber cable.',
        },
        { pieza: 'recolector', texto: 'Pasa ahora y ya no puede llevársela.' },
      ],
    },
    {
      id: 'entre-dos-preguntas',
      titulo: 'Pedírsela dos veces',
      pasos: [
        { pieza: 'debil', texto: 'El programa pregunta si está. Está, y no se la guarda.' },
        { pieza: 'recolector', texto: 'Pasa justo entonces, y la foto cae.' },
        { pieza: 'debil', texto: 'El programa la pide para usarla y recibe `null`.' },
      ],
    },
    {
      id: 'vuelve',
      titulo: 'Si un finalizador la devuelve',
      pasos: [
        { pieza: 'foto', texto: 'Ya no la sujeta nadie. Antes de tirarla se ejecuta su `finalize`.' },
        { pieza: 'fuerte', texto: 'Ese método la guarda en una variable, y vuelve a colgar de un cable.' },
        {
          pieza: 'fantasma',
          texto: 'La goma y el hilo no se vuelven a atar. Esta no se ha enterado de nada.',
        },
        { pieza: 'cola', texto: 'Cuando se suelta otra vez, se va, y ahora sí llega la fantasma.' },
      ],
    },
    {
      id: 'nadie-guarda-la-fantasma',
      titulo: 'Si nadie guarda la fantasma',
      pasos: [
        { pieza: 'fantasma', texto: 'El programa la crea y no la deja en ningún sitio. Es otro objeto.' },
        { pieza: 'recolector', texto: 'Pasa y se lleva las dos, la foto y la fantasma.' },
        { pieza: 'cola', texto: 'No llega nada. La cola no sabe a quién esperaba.' },
        { pieza: 'cleaner', texto: 'El montón se llena otra vez, y el archivo sigue abierto.' },
      ],
    },
    {
      id: 'el-hilo-esta-con-otra',
      titulo: 'Si el hilo está con otra',
      pasos: [
        { pieza: 'cleaner', texto: 'Trabaja en la acción de otra foto, que tarda dos segundos.' },
        { pieza: 'cola', texto: 'La nuestra se va, y su fantasma se pone a esperar.' },
        { pieza: 'cleaner', texto: 'Acaba con la otra, y entonces cierra este archivo.' },
      ],
    },
    {
      id: 'cerrar-antes',
      titulo: 'Cerrar sin esperar a nadie',
      pasos: [
        { pieza: 'cleaner', texto: 'El programa llama a `clean()` y el archivo se cierra en ese momento.' },
        { pieza: 'fantasma', texto: 'Se da de baja. La foto puede seguir colgada, y a ella le da igual.' },
        { pieza: 'recolector', texto: 'Más tarde se suelta la foto y se la lleva, como a cualquier otra.' },
        { pieza: 'cola', texto: 'No llega nada, y así el archivo no se cierra dos veces.' },
      ],
    },
    {
      id: 'la-accion-la-tiene',
      titulo: 'Si la acción lleva la foto dentro',
      pasos: [
        {
          pieza: 'cleaner',
          texto: 'La acción necesita el nombre de la foto, y para tenerlo guarda la foto entera.',
        },
        { pieza: 'fuerte', texto: 'El programa suelta su cable y la foto no se mueve.' },
        { pieza: 'recolector', texto: 'Encuentra el cable que sale de quien limpia, y la deja.' },
        { pieza: 'cola', texto: 'Se llena el montón y sigue vacía. La fantasma no va a llegar nunca.' },
      ],
    },
  ],
};

export default lamina;
