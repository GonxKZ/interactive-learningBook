import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const CONCEPTOS: Cita = { recurso: '03-especificacion-2025-linux-mm-concepts', lugar: 'Reclaim' };
const GORMAN: Cita = { recurso: '03-libro-2004-gorman-understand', lugar: '§10.1, p. 154' };
const DOWN: Cita = { recurso: '03-guia_curso-2018-down-swap', lugar: 'Reclaimable/unreclaimable memory' };
const VM: Cita = { recurso: '03-especificacion-2025-kdoc-admin_sysctl_vm', lugar: 'page-cluster' };
const ZSWAP: Cita = { recurso: '03-especificacion-2025-kdoc-zswap', lugar: 'Overview' };

const lamina: Lamina = {
  id: 'lam-memoria-como-cache-de-paginas',
  titulo: 'La memoria, como caché de todas las páginas',
  pregunta: 'Cuando falta un marco, ¿de dónde sale, y adónde va lo que había dentro?',
  omite: [
    'Se ven las dos listas clásicas. Con MGLRU las páginas se reparten en más grupos, y las dos generaciones más jóvenes hacen el papel de la lista activa.',
    'Linux lleva listas distintas para las páginas anónimas y las de archivo, y otras por cada grupo de control. Aquí hay una pareja.',
    'Los marcos del propio sistema operativo casi nunca se pueden vaciar y no se han dibujado.',
    'Hay dieciséis marcos para que se puedan contar. Un ordenador con 32 GiB tiene más de ocho millones.',
  ],
  fuentes: [CONCEPTOS, GORMAN, DOWN, VM, ZSWAP],
  piezas: [
    {
      id: 'ram',
      padre: null,
      nombre: 'La memoria física',
      categoria: 'implementacion',
      queEs: 'Todos los marcos que hay, repartidos entre los procesos y los archivos.',
      porQue: 'Los programas piden más de lo que cabe, así que hay que compartirla y decidir quién se queda.',
      detalle: [
        'Cuando el ordenador lleva un rato leyendo archivos puede que casi no queden marcos vacíos, y eso no quiere decir que falte memoria.',
      ],
    },
    {
      id: 'ram/libres',
      padre: 'ram',
      nombre: 'Los marcos vacíos',
      ingles: 'free pages',
      categoria: 'implementacion',
      queEs: 'Una reserva pequeña, lista para quien pida.',
      porQue: 'Si no hubiera ninguno, cada petición tendría que esperar a que se vaciase un marco.',
      sinElla: 'Todos los programas se pararían en cada petición de memoria.',
      cita: CONCEPTOS,
    },
    {
      id: 'ram/activas',
      padre: 'ram',
      nombre: 'Las páginas activas',
      ingles: 'active list',
      categoria: 'implementacion',
      queEs: 'Las que se han usado más de una vez hace poco.',
      porQue: 'Pretende guardar juntos los conjuntos de trabajo de todos los procesos.',
      termino: 'conjunto-de-trabajo',
      cita: GORMAN,
    },
    {
      id: 'ram/inactivas',
      padre: 'ram',
      nombre: 'Las páginas inactivas',
      ingles: 'inactive list',
      categoria: 'implementacion',
      queEs: 'Las candidatas a salir. Por un extremo entran las nuevas y por el otro se echa.',
      porQue: 'Da tiempo a ver si una página recién llegada se vuelve a usar antes de decidir.',
      sinElla: 'No habría entre quién elegir, y se echarían páginas en uso.',
      cita: GORMAN,
    },
    {
      id: 'ram/inactivas/mas-viejas',
      padre: 'ram/inactivas',
      nombre: 'Las que llevan más tiempo en la lista',
      categoria: 'implementacion',
      queEs: 'Las del extremo por el que se echa.',
      porQue: 'Son las primeras que se miran cuando hacen falta marcos.',
      cita: GORMAN,
    },
    {
      id: 'kswapd',
      padre: null,
      nombre: '`kswapd`',
      categoria: 'implementacion',
      queEs: 'Un hilo de Linux que vacía marcos cuando quedan pocos.',
      porQue: 'Así los programas encuentran marcos libres sin tener que esperar.',
      sinElla: 'Cada programa tendría que vaciar los marcos que necesita, parado mientras tanto.',
      detalle: [
        'Despierta cuando los marcos libres bajan de una marca. Si bajan de otra más baja, el programa que pide se para a vaciar él mismo.',
      ],
      cita: CONCEPTOS,
    },
    {
      id: 'archivos',
      padre: null,
      nombre: 'Los archivos del disco',
      categoria: 'implementacion',
      queEs: 'El sitio al que vuelven las páginas de archivo.',
      porQue: 'Una página que ya está aquí se puede tirar de la memoria sin escribir nada.',
      termino: 'cache-de-paginas',
      capitulo: 'archivos-en-memoria',
    },
    {
      id: 'zswap',
      padre: null,
      nombre: '`zswap`',
      categoria: 'implementacion',
      queEs: 'Una zona de la RAM con páginas anónimas comprimidas.',
      porQue: 'Descomprimir una página es más rápido que leerla del disco.',
      detalle: ['Es opcional. En la máquina de este libro está apagado.'],
      cita: ZSWAP,
    },
    {
      id: 'intercambio',
      padre: null,
      nombre: 'El espacio de intercambio',
      ingles: 'swap',
      categoria: 'implementacion',
      queEs: 'Un trozo del disco para las páginas que no vienen de ningún archivo.',
      porQue: 'Sin él, esas páginas no se pueden echar aunque lleven días sin usarse.',
      sinElla: 'Solo se podrían vaciar marcos con páginas de archivos.',
      cifras: [
        {
          nombre: 'Páginas que se leen de una vez',
          valor: '8',
          categoria: 'implementacion',
          matiz: 'con `page-cluster` a 3, el valor que viene puesto',
          cita: VM,
        },
      ],
      termino: 'espacio-de-intercambio',
      cita: DOWN,
    },
    {
      id: 'asesino',
      padre: null,
      nombre: 'El asesino por falta de memoria',
      ingles: 'OOM killer',
      categoria: 'implementacion',
      queEs: 'Lo último que hace Linux cuando no puede vaciar nada, matar un proceso.',
      porQue: 'Perder uno es mejor que dejar parada la máquina entera.',
      cita: { recurso: '03-especificacion-2025-linux-mm-concepts', lugar: 'OOM killer' },
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'kswapd',
      hacia: 'ram/inactivas',
      explicacion: 'Busca aquí a quién echar, empezando por el extremo más viejo.',
    },
    {
      tipo: 'controla',
      desde: 'kswapd',
      hacia: 'ram/inactivas/mas-viejas',
      explicacion: 'Son las primeras que mira. Si no se han vuelto a usar, salen ellas.',
    },
    {
      tipo: 'alimenta',
      desde: 'kswapd',
      hacia: 'ram/libres',
      explicacion: 'Los marcos que vacía pasan a la reserva.',
    },
    {
      tipo: 'alimenta',
      desde: 'ram/inactivas',
      hacia: 'ram/activas',
      explicacion: 'Una página que se vuelve a usar mientras está aquí sube a la lista activa.',
    },
    {
      tipo: 'compite',
      desde: 'ram/activas',
      hacia: 'ram/inactivas',
      explicacion:
        'Comparten los mismos marcos. Cuando la activa crece demasiado, sus páginas más viejas bajan a la inactiva.',
    },
    {
      tipo: 'alimenta',
      desde: 'archivos',
      hacia: 'ram/inactivas',
      explicacion: 'Una página leída del disco entra por la lista inactiva.',
    },
    {
      tipo: 'copia',
      desde: 'ram/inactivas',
      hacia: 'archivos',
      explicacion:
        'Si la página de archivo está sucia, se escribe en su sitio antes de vaciar el marco. Si no, se tira.',
    },
    {
      tipo: 'copia',
      desde: 'ram/inactivas',
      hacia: 'zswap',
      explicacion: 'Una página anónima que va camino del disco se intenta guardar aquí, comprimida.',
    },
    {
      tipo: 'copia',
      desde: 'zswap',
      hacia: 'intercambio',
      explicacion: 'Cuando la zona se llena, las que llevan más tiempo salen al disco.',
    },
    {
      tipo: 'copia',
      desde: 'ram/inactivas',
      hacia: 'intercambio',
      explicacion: 'Sin `zswap`, la página anónima se escribe directamente en el disco.',
    },
    {
      tipo: 'alimenta',
      desde: 'asesino',
      hacia: 'ram/libres',
      explicacion: 'Todos los marcos del proceso que muere quedan vacíos de golpe.',
    },
  ],
  recorridos: [
    {
      id: 'falta-un-marco',
      titulo: 'De dónde sale un marco',
      pasos: [
        {
          pieza: 'ram/libres',
          texto: 'Un programa necesita un marco y se lleva uno vacío. Quedan pocos.',
        },
        {
          pieza: 'kswapd',
          texto: 'Al bajar de la marca, `kswapd` despierta. El programa sigue con lo suyo.',
        },
        {
          pieza: 'ram/inactivas/mas-viejas',
          texto: 'Mira las páginas más viejas de la lista inactiva. A las que se han vuelto a usar las deja.',
        },
        {
          pieza: 'archivos',
          texto: 'Una página de archivo limpia se tira sin escribir nada, porque el disco ya la tiene.',
        },
        {
          pieza: 'intercambio',
          texto: 'Una página anónima se escribe antes aquí, y en la tabla del proceso queda apuntado dónde.',
        },
        {
          pieza: 'ram/libres',
          texto: 'Los dos marcos pasan a la reserva para el siguiente que pida.',
        },
      ],
    },
    {
      id: 'no-queda-nada',
      titulo: 'Cuando no se puede vaciar ninguno',
      pasos: [
        {
          pieza: 'ram',
          texto:
            'Las páginas de archivo ya se han ido. Todas las que quedan son anónimas, y se están usando.',
        },
        {
          pieza: 'intercambio',
          texto: 'No hay intercambio, o está lleno, y las anónimas no tienen adónde ir.',
        },
        {
          pieza: 'asesino',
          texto: 'Linux elige el proceso con la nota más alta y lo mata.',
        },
        {
          pieza: 'ram/libres',
          texto: 'Sus marcos vuelven a la reserva y los demás programas siguen.',
        },
      ],
    },
  ],
};

export default lamina;
