import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const AOSA = '16_lib_2012_aosa_v2_distsys';
const PRIMER = '16_gui_2026_donnemartin_system_design_primer';
const SEPARAR: Cita = { recurso: AOSA, lugar: '«Services»' };
const COPIAS: Cita = { recurso: AOSA, lugar: '«Redundancy»' };
const PARTIR: Cita = { recurso: AOSA, lugar: '«Partitions»' };
const CACHES: Cita = { recurso: AOSA, lugar: '«Caches» y «Distributed Cache»' };
const INDICES: Cita = { recurso: AOSA, lugar: '«Indexes»' };
const COLAS: Cita = { recurso: AOSA, lugar: '«Queues»' };
const REPARTIR: Cita = { recurso: AOSA, lugar: '«Load Balancers»' };
const CDN: Cita = { recurso: PRIMER, lugar: '«Content delivery network»' };
const PROXY: Cita = { recurso: PRIMER, lugar: '«Reverse proxy (web server)»' };

const piezas: readonly Pieza[] = [
  {
    id: 'fuera',
    padre: null,
    nombre: 'Fuera de casa',
    categoria: 'ilustracion',
    queEs: 'Lo que pasa antes de que una petición llegue a nuestros servidores.',
    porQue: 'Las fotos que se queden aquí no las tenemos que enviar nosotros.',
    cita: CDN,
  },
  {
    id: 'fuera/persona',
    padre: 'fuera',
    nombre: 'Quien mira y quien sube',
    categoria: 'ilustracion',
    queEs: 'Diez millones de personas al día. Entre todas suben dos millones de fotos y ven mil millones.',
    porQue: 'Por cada foto que entra salen quinientas, y por eso leer y subir van por caminos distintos.',
    cita: SEPARAR,
  },
  {
    id: 'fuera/cdn',
    padre: 'fuera',
    nombre: 'La red de distribución',
    ingles: 'content delivery network',
    categoria: 'implementacion',
    queEs: 'Servidores de otra empresa en muchas ciudades, con copias de las fotos que más se piden.',
    porQue: 'La foto sale de cerca, y a nosotros nos llega solo la que allí no tienen.',
    sinElla: 'Las mil millones saldrían de nuestros enlaces, y quien viva lejos esperaría por cada una.',
    termino: 'red-de-distribucion-de-contenidos',
    cita: CDN,
  },
  {
    id: 'puerta',
    padre: null,
    nombre: 'La puerta',
    categoria: 'implementacion',
    queEs:
      'La parte que comparten las dos clases de peticiones, unas máquinas iguales en las que no se guarda nada.',
    porQue: 'Se puede poner una más o quitar una sin tocar lo de detrás.',
    cita: COPIAS,
  },
  {
    id: 'puerta/balanceador',
    padre: 'puerta',
    nombre: 'El balanceador',
    ingles: 'load balancer',
    categoria: 'implementacion',
    queEs: 'Lleva cada conexión a uno de los servidores de la puerta que esté bien.',
    porQue: 'Con él hay una sola dirección hacia fuera y muchas máquinas detrás.',
    sinElla: 'Al caerse una máquina, la gente a la que el DNS había mandado a ella se quedaría sin servicio.',
    capitulo: 'repartir-carga-y-maquinas',
    cita: REPARTIR,
  },
  {
    id: 'puerta/proxy',
    padre: 'puerta',
    nombre: 'El proxy inverso',
    ingles: 'reverse proxy',
    categoria: 'implementacion',
    queEs: 'Descifra la petición, mira qué pide y se la pasa a los de leer o a los de subir.',
    porQue: 'Los de dentro no tienen que saber de cifrado ni de clientes lentos.',
    sinElla: 'Cada servicio tendría su dirección y se ocuparía de todo eso por su cuenta.',
    termino: 'proxy-inverso',
    cita: PROXY,
  },
  {
    id: 'leer',
    padre: null,
    nombre: 'El camino de leer',
    categoria: 'implementacion',
    queEs: 'Los servidores que solo enseñan fotos. Son muchos, y ninguno tiene nada propio.',
    porQue:
      'Aquí van 34\u202f722 peticiones por segundo en la hora punta, y conviene poder crecer sin tocar lo de subir.',
    cita: SEPARAR,
  },
  {
    id: 'leer/cache',
    padre: 'leer',
    nombre: 'La caché',
    ingles: 'distributed cache',
    categoria: 'implementacion',
    queEs: 'Las fotos de estos días en la memoria de unas cuantas máquinas, cada una con su parte.',
    porQue: 'Si contesta a 95 de cada 100, a los discos les llegan 5.',
    sinElla: 'Harían falta 347 discos solo para dar abasto con las lecturas, aunque cupiera todo en menos.',
    capitulo: 'almacenes-de-hiperescala',
    cita: CACHES,
  },
  {
    id: 'leer/junta',
    padre: 'leer',
    nombre: 'Quien junta peticiones',
    ingles: 'collapsed forwarding',
    categoria: 'implementacion',
    queEs: 'Está detrás de la caché. Si cien peticiones buscan a la vez la misma foto, hace una lectura.',
    porQue: 'La foto que más se pide es justo la que más daño hace cuando no está en la caché.',
    termino: 'reenvio-agrupado',
    cita: { recurso: AOSA, lugar: '«Proxies»' },
  },
  {
    id: 'subir',
    padre: null,
    nombre: 'El camino de subir',
    categoria: 'implementacion',
    queEs: 'Los servidores que reciben fotos. Cada conexión dura lo que tarde la línea de quien la sube.',
    porQue: 'Con las lecturas en otra parte, una tarde con muchas subidas no deja a nadie sin ver nada.',
    cita: SEPARAR,
  },
  {
    id: 'subir/cola',
    padre: 'subir',
    nombre: 'La cola',
    ingles: 'queue',
    categoria: 'implementacion',
    queEs: 'El trabajo que queda por hacer con cada foto que ya está guardada.',
    porQue: 'A quien la sube se le contesta en cuanto está a salvo, y lo demás se hace después.',
    sinElla:
      'La persona esperaría a que estuvieran hechas las versiones pequeñas, y en un mal rato, a las de los demás.',
    capitulo: 'colas-y-contrapresion',
    cita: COLAS,
  },
  {
    id: 'subir/obreros',
    padre: 'subir',
    nombre: 'Los que hacen las pequeñas',
    ingles: 'workers',
    categoria: 'implementacion',
    queEs:
      'Programas que cogen una foto de la cola, hacen las versiones reducidas y la apuntan en el índice.',
    porQue:
      'Si se cae uno, la foto sigue en la cola y la coge otro. Puede que se haga dos veces, y no pasa nada.',
    cita: COLAS,
  },
  {
    id: 'datos',
    padre: null,
    nombre: 'Donde están las cosas',
    categoria: 'implementacion',
    queEs: 'Lo único que no se puede volver a arrancar en otra parte si se pierde.',
    porQue: 'A lo de arriba le da igual en qué máquina corre porque todo lo que hay que recordar está aquí.',
    cita: COPIAS,
  },
  {
    id: 'datos/indice',
    padre: 'datos',
    nombre: 'El índice',
    ingles: 'index',
    categoria: 'implementacion',
    queEs: 'De quién es cada foto, qué título tiene y en qué disco está. Va partido por dueño.',
    porQue: 'Con 16 bytes por foto, saber dónde están todas las de un año cabe en 12 GB de memoria.',
    sinElla: 'Para encontrar una foto habría que preguntar en todos los discos.',
    capitulo: 'repartir-datos',
    cita: INDICES,
  },
  {
    id: 'datos/almacen',
    padre: 'datos',
    nombre: 'El almacén de fotos',
    categoria: 'implementacion',
    queEs: 'Los bytes, en discos, con tres copias de cada foto en sitios distintos.',
    porQue:
      'Una foto no cambia nunca después de subirla, y eso quita casi todos los problemas de tener copias.',
    capitulo: 'almacenes-de-hiperescala',
    cita: COPIAS,
  },
  {
    id: 'datos/almacen/partes',
    padre: 'datos/almacen',
    nombre: 'Las partes',
    ingles: 'partitions',
    categoria: 'implementacion',
    queEs: 'Cada disco tiene unas fotos, y se añaden discos cuando se llenan los que hay.',
    porQue: 'Son 4,6 PB al año, y no hay máquina en la que quepan.',
    capitulo: 'repartir-datos',
    cita: PARTIR,
  },
];

const alimenta = (desde: string, hacia: string, explicacion: string): Relacion => ({
  tipo: 'alimenta',
  desde,
  hacia,
  explicacion,
});
const precede = (desde: string, hacia: string, explicacion: string): Relacion => ({
  tipo: 'precede',
  desde,
  hacia,
  explicacion,
});

const lamina: Lamina = {
  id: 'lam-servicio-de-imagenes',
  titulo: 'Un servicio de fotos, por capas',
  pregunta: '¿Qué se nota desde fuera si quitas una de estas piezas?',
  piezas,
  relaciones: [
    alimenta(
      'fuera/persona',
      'fuera/cdn',
      'Para ver una foto se pregunta primero al servidor que quede cerca.',
    ),
    alimenta('fuera/cdn', 'puerta/balanceador', 'Pide aquí las que no tiene, y las guarda para la próxima.'),
    alimenta('fuera/persona', 'puerta/balanceador', 'Las subidas vienen directas.'),
    alimenta('puerta/balanceador', 'puerta/proxy', 'Elige uno de los que estén bien.'),
    alimenta('puerta/proxy', 'leer', 'Le pasa las peticiones de ver.'),
    alimenta('puerta/proxy', 'subir', 'Le pasa las fotos nuevas.'),
    precede('leer/cache', 'leer/junta', 'Primero se mira en la memoria. Lo que falte se pide una sola vez.'),
    alimenta('leer/junta', 'datos/indice', 'Pregunta en qué disco está.'),
    alimenta('datos/almacen', 'leer/cache', 'La foto se queda allí para el siguiente que la pida.'),
    {
      tipo: 'apunta',
      desde: 'datos/indice',
      hacia: 'datos/almacen',
      explicacion: 'Guarda el disco, la posición y lo que ocupa.',
    },
    precede(
      'datos/almacen',
      'subir/cola',
      'La foto se guarda antes de contestar y antes de apuntar trabajo.',
    ),
    alimenta('subir', 'datos/almacen', 'Deja la foto tal como ha llegado.'),
    alimenta('subir/cola', 'subir/obreros', 'Cogen la siguiente cuando pueden.'),
    alimenta('subir/obreros', 'datos/almacen', 'Dejan al lado las versiones reducidas.'),
    precede(
      'datos/almacen',
      'datos/indice',
      'Se apunta lo último. Mientras no esté apuntada, la foto no existe para nadie.',
    ),
    {
      tipo: 'posee',
      desde: 'datos/almacen/partes',
      hacia: 'datos/almacen',
      explicacion: 'Entre todas tienen el almacén entero, y ninguna lo sabe.',
    },
  ],
  recorridos: [
    {
      id: 'ver-una',
      titulo: 'Alguien mira una foto',
      pasos: [
        {
          pieza: 'fuera/cdn',
          texto: 'Casi siempre acaba aquí, porque otro de la misma ciudad la ha visto hace poco.',
        },
        { pieza: 'puerta/proxy', texto: 'Si no, la petición llega a nuestra puerta y va hacia los de leer.' },
        { pieza: 'leer/cache', texto: 'Se mira en la memoria de la máquina a la que le toca esa foto.' },
        { pieza: 'leer/junta', texto: 'No está. Si alguien la ha pedido ya, se espera a la suya.' },
        { pieza: 'datos/indice', texto: 'Dice en qué disco está y en qué posición.' },
        {
          pieza: 'datos/almacen',
          texto: 'Una lectura, y de vuelta por el mismo camino, dejando copia en la caché.',
        },
      ],
    },
    {
      id: 'subir-una',
      titulo: 'Alguien sube una foto',
      pasos: [
        {
          pieza: 'puerta/proxy',
          texto: 'La subida va hacia los de subir, que tienen sus propias conexiones.',
        },
        { pieza: 'datos/almacen', texto: 'Se guarda la grande en tres discos.' },
        { pieza: 'subir/cola', texto: 'Se apunta que hay que hacer las pequeñas, y se contesta.' },
        { pieza: 'subir/obreros', texto: 'Un rato después alguien las hace.' },
        {
          pieza: 'datos/indice',
          texto: 'Por último se apunta la foto, y desde ese momento la ve todo el mundo.',
        },
      ],
    },
  ],
  omite: [
    'Las cuentas de usuario, los comentarios y la búsqueda, que tendrían sus propios servicios.',
    'Lo que vigila todo lo demás, sin lo que no se sabría que algo va mal.',
    'La red de dentro y las copias de cada servidor.',
  ],
  fuentes: [SEPARAR, COPIAS, PARTIR, CACHES, INDICES, COLAS, CDN, PROXY],
};

export default lamina;
