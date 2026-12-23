import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const MESH = '04-paper-2019-powers-mesh-2019';
const IDEA: Cita = { recurso: MESH, lugar: '§1 y §2.1' };
const AL_AZAR: Cita = { recurso: MESH, lugar: '§2.2' };
const EN_MARCHA: Cita = { recurso: MESH, lugar: '§4.5.2' };

const objeto = (
  padre: 'marco-1' | 'marco-2',
  { id, nombre, casilla, porQue }: { id: string; nombre: string; casilla: number; porQue: string },
): Pieza => ({
  id: `${padre}/${id}`,
  padre,
  nombre,
  categoria: 'ilustracion',
  queEs: `Un objeto de 256 bytes en la casilla ${casilla} de las 16 que tiene la página.`,
  porQue,
  cifras: [
    {
      nombre: 'Distancia al principio de la página',
      valor: `${casilla * 256} bytes`,
      categoria: 'ilustracion',
    },
  ],
});

const piezas: readonly Pieza[] = [
  {
    id: 'pagina-1',
    padre: null,
    nombre: 'La primera página virtual',
    categoria: 'implementacion',
    queEs: 'Las 4096 direcciones en las que el programa guarda a Ana y a Eva.',
    porQue:
      'El programa solo conoce direcciones virtuales. Mientras estas no cambien, sus punteros siguen valiendo.',
    termino: 'puntero',
    capitulo: 'memoria-virtual',
    cita: IDEA,
  },
  {
    id: 'pagina-2',
    padre: null,
    nombre: 'La segunda página virtual',
    categoria: 'implementacion',
    queEs: 'Las 4096 direcciones siguientes, con Leo y Sol.',
    porQue:
      'Es la que se queda sin memoria propia. Sus direcciones siguen existiendo, y a partir de ahora llevan al marco de la otra.',
    capitulo: 'memoria-virtual',
    cita: IDEA,
  },
  {
    id: 'tabla',
    padre: null,
    nombre: 'La tabla de páginas',
    ingles: 'page table',
    categoria: 'implementacion',
    queEs: 'La lista del núcleo que dice en qué marco está cada página virtual.',
    porQue:
      'Es lo único que hay que cambiar para que una dirección lleve a otra memoria. El procesador la consulta en cada acceso, y el programa no se entera.',
    sinElla:
      'Una dirección sería un sitio fijo de la memoria, y juntar dos páginas obligaría a cambiar cada puntero.',
    capitulo: 'traducir-direcciones',
    cita: { recurso: MESH, lugar: '§1' },
  },
  {
    id: 'marco-1',
    padre: null,
    nombre: 'El marco que se queda',
    ingles: 'physical page',
    categoria: 'implementacion',
    queEs: 'Los 4 KiB de memoria de verdad que acaban con los cuatro objetos.',
    porQue: 'Tenía 14 casillas libres, y entre ellas estaban las dos que necesitaba la otra página.',
    cifras: [{ nombre: 'Casillas', valor: '16 de 256 bytes', categoria: 'ilustracion' }],
    cita: IDEA,
  },
  objeto('marco-1', {
    id: 'ana',
    nombre: 'Ana',
    casilla: 1,
    porQue: 'Ya estaba aquí. No se mueve ni cambia nada para quien la use.',
  }),
  objeto('marco-1', {
    id: 'eva',
    nombre: 'Eva',
    casilla: 9,
    porQue: 'Si Leo o Sol hubieran estado en la casilla 9, estas dos páginas no se podrían juntar.',
  }),
  objeto('marco-1', {
    id: 'copia-de-leo',
    nombre: 'La copia de Leo',
    casilla: 4,
    porQue:
      'Tiene que caer en la misma casilla que en su página, porque la dirección virtual lleva dentro la distancia al principio y esa no se traduce.',
  }),
  objeto('marco-1', {
    id: 'copia-de-sol',
    nombre: 'La copia de Sol',
    casilla: 14,
    porQue: 'La casilla 14 estaba libre aquí. Con que una sola hubiera chocado, no se podría hacer.',
  }),
  {
    id: 'marco-1/huecos',
    padre: 'marco-1',
    nombre: 'Las casillas libres',
    categoria: 'ilustracion',
    queEs: 'Doce casillas de 256 bytes que siguen libres después de juntar.',
    porQue:
      'El asignador puede seguir repartiéndolas, y ahora se llega a cada una por dos direcciones distintas.',
    familia: { cuantas: 12, seDistinguenPor: 'su lugar en la página' },
  },
  {
    id: 'marco-2',
    padre: null,
    nombre: 'El marco que sobra',
    ingles: 'physical page',
    categoria: 'implementacion',
    queEs: 'Otros 4 KiB de memoria, que solo guardaban dos objetos.',
    porQue: 'Se devuelve al sistema en cuanto nadie lo mira. Es lo que se gana con todo esto.',
    cita: IDEA,
  },
  objeto('marco-2', {
    id: 'leo',
    nombre: 'Leo',
    casilla: 4,
    porQue: 'Mientras se copia nadie puede escribir en él, o la copia se quedaría vieja.',
  }),
  objeto('marco-2', {
    id: 'sol',
    nombre: 'Sol',
    casilla: 14,
    porQue: 'Está en una casilla que en la otra página no usa nadie.',
  }),
  {
    id: 'puntero-a-leo',
    padre: null,
    nombre: 'El puntero a Leo',
    categoria: 'ilustracion',
    queEs: 'Una variable del programa con la dirección virtual de Leo.',
    porQue:
      'El asignador no sabe que existe, ni cuántos más hay. Por eso no puede mover el objeto a otra dirección y avisar.',
    termino: 'puntero',
    cita: IDEA,
  },
];

const lamina: Lamina = {
  id: 'lam-mesh-dos-paginas-en-una',
  titulo: 'Dos páginas virtuales y un solo marco',
  pregunta: '¿Cómo se ahorra una página de memoria sin cambiar ninguna dirección?',
  piezas,
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'puntero-a-leo',
      hacia: 'pagina-2',
      explicacion: 'Guarda la dirección 1024 de la segunda página, antes y después.',
    },
    {
      tipo: 'necesita',
      desde: 'pagina-1',
      hacia: 'tabla',
      explicacion: 'Su línea de la tabla dice que está en el primer marco, y no cambia.',
    },
    {
      tipo: 'necesita',
      desde: 'pagina-2',
      hacia: 'tabla',
      explicacion: 'Su línea es la única que se cambia. Pasa del segundo marco al primero.',
    },
    {
      tipo: 'controla',
      desde: 'tabla',
      hacia: 'marco-1',
      explicacion: 'Al final llegan aquí las dos páginas virtuales.',
    },
    {
      tipo: 'copia',
      desde: 'marco-1/copia-de-leo',
      hacia: 'marco-2/leo',
      explicacion: 'Los 256 bytes se copian a la misma distancia del principio.',
    },
    {
      tipo: 'copia',
      desde: 'marco-1/copia-de-sol',
      hacia: 'marco-2/sol',
      explicacion: 'Igual que Leo, y en la misma pasada.',
    },
    {
      tipo: 'transforma',
      desde: 'marco-1/huecos',
      hacia: 'marco-1/copia-de-sol',
      explicacion: 'Una casilla libre deja de serlo cuando recibe un objeto de la otra página.',
    },
    {
      tipo: 'posee',
      desde: 'pagina-1',
      hacia: 'marco-1/ana',
      explicacion: 'El programa llega a Ana por esta página, y así sigue después de juntar.',
    },
    {
      tipo: 'compite',
      desde: 'marco-1/eva',
      hacia: 'marco-1/copia-de-leo',
      explicacion: 'Se juntan porque están en casillas distintas. Dos objetos en la misma no caben.',
    },
  ],
  recorridos: [
    {
      id: 'juntar',
      titulo: 'Juntar las dos páginas',
      pasos: [
        { pieza: 'marco-2', texto: 'Hay dos páginas casi vacías. Esta guarda dos objetos y ocupa 4 KiB.' },
        {
          pieza: 'marco-1/huecos',
          texto: 'En la otra están libres justo las casillas 4 y 14, las que ocupan Leo y Sol.',
        },
        { pieza: 'marco-1/copia-de-leo', texto: 'Se copia a Leo en la casilla 4.' },
        { pieza: 'marco-1/copia-de-sol', texto: 'Se copia a Sol en la casilla 14.' },
        { pieza: 'tabla', texto: 'La segunda página virtual pasa a llevar al primer marco.' },
        { pieza: 'marco-2', texto: 'Ya no lo mira nadie, y vuelve al sistema.' },
      ],
    },
    {
      id: 'leer-a-leo',
      titulo: 'Leer a Leo con el puntero de siempre',
      pasos: [
        { pieza: 'puntero-a-leo', texto: 'El programa usa la dirección que guardó antes de juntar nada.' },
        { pieza: 'pagina-2', texto: 'Es la dirección 1024 de la segunda página, y no ha cambiado.' },
        { pieza: 'tabla', texto: 'El procesador mira dónde está esa página. Ahora está en el primer marco.' },
        { pieza: 'marco-1/copia-de-leo', texto: 'A 1024 bytes del principio está Leo.' },
      ],
    },
  ],
  omite: [
    'Las casillas y los nombres son los del programa del capítulo. Mesh junta grupos de una o varias páginas y elige las parejas entre cientos, comparando mapas de bits.',
    'La tabla del dibujo tiene dos líneas. La de verdad tiene varios niveles y la TLB guarda copias que hay que tirar al cambiarla.',
    'No se ve cómo se evita que otro hilo escriba mientras se copia. Mesh deja la página en solo lectura y hace esperar a quien lo intente.',
  ],
  fuentes: [IDEA, AL_AZAR, EN_MARCHA],
};

export default lamina;
