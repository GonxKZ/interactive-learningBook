import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const dijkstra: Cita = {
  recurso: '09-1975-dijkstra-et-al-ewd520-on-the-fly-gc',
  lugar: 'EWD520-3 a EWD520-5',
};
const wilson: Cita = {
  recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques',
  lugar: '§3.1 a §3.3, pp. 18 a 22',
};
const g1: Cita = {
  recurso: '09-2026-hotspot-gc-tuning-guide-se25',
  lugar: 'cap. 7, PDF p. 38',
};
const zgc: Cita = {
  recurso: '09-2023-jep-439-generational-zgc',
  lugar: '«SATB marking barriers»',
};

const elMonton: readonly Pieza[] = [
  {
    id: 'monton',
    padre: null,
    nombre: 'El montón a medio marcar',
    categoria: 'ilustracion',
    queEs: 'Tres objetos, en el momento en que el programa se mete entre dos pasos del recolector.',
    porQue: 'Es el caso más pequeño en el que se puede perder algo.',
  },
  {
    id: 'recolector',
    padre: 'monton',
    nombre: 'El recolector',
    categoria: 'ilustracion',
    queEs: 'Mira los objetos de uno en uno, y apunta los que encuentra detrás de cada flecha.',
    porQue: 'De ver el montón entero de una vez no hay manera, y el programa se cuela entre dos miradas.',
    cita: dijkstra,
  },
  {
    id: 'pendientes',
    padre: 'monton',
    nombre: 'Los pendientes',
    categoria: 'ilustracion',
    queEs: 'Los objetos a los que se ha llegado y que faltan por mirar.',
    porQue: 'Cuando no queda ninguno, el recolector ha terminado.',
    sinElla: 'Habría que recorrer la memoria una y otra vez buscando los que faltan.',
    cita: wilson,
  },
  {
    id: 'gris',
    padre: 'monton',
    nombre: '`a`, gris',
    categoria: 'ilustracion',
    queEs: 'Alcanzado y sin mirar. Está en la lista de pendientes.',
    porQue: 'Mientras haya alguno, el marcado no ha terminado.',
    sinElla: 'No quedaría apuntado qué falta por mirar.',
    cita: dijkstra,
  },
  {
    id: 'negro',
    padre: 'monton',
    nombre: '`b`, negro',
    categoria: 'ilustracion',
    queEs: 'Alcanzado y mirado. El recolector no piensa volver.',
    porQue: 'Si volviera a los que ya ha mirado, no se sabría cuándo acaba.',
    cita: dijkstra,
  },
  {
    id: 'blanco',
    padre: 'monton',
    nombre: '`c`, blanco',
    categoria: 'ilustracion',
    queEs: 'Aún no se ha llegado a él. Si al final sigue así, se libera.',
    porQue: 'Aquí el programa lo está usando, y lo que le pase depende de las dos flechas.',
    cita: dijkstra,
  },
];

const elPrograma: readonly Pieza[] = [
  {
    id: 'programa',
    padre: null,
    nombre: 'El programa',
    categoria: 'ilustracion',
    queEs: 'Sigue en marcha mientras se marca. En dos escrituras pasa `c` de `a` a `b`.',
    porQue: 'Con una sola de las dos no se pierde nada.',
    cita: dijkstra,
  },
  {
    id: 'la-que-se-pone',
    padre: 'programa',
    nombre: 'La flecha nueva, de `b` a `c`',
    categoria: 'ilustracion',
    queEs: 'Sale de un negro y llega a un blanco. Es la que prohíbe la regla.',
    porQue: 'El recolector no la va a ver, porque ya ha pasado por `b`.',
    cita: dijkstra,
  },
  {
    id: 'la-que-se-quita',
    padre: 'programa',
    nombre: 'La flecha vieja, de `a` a `c`',
    categoria: 'ilustracion',
    queEs: 'El camino por el que el recolector iba a llegar a `c`.',
    porQue: 'Si se queda, `c` se marca al mirar `a`, y la otra flecha da igual.',
    cita: wilson,
  },
  {
    id: 'variable',
    padre: 'programa',
    nombre: 'La variable `x`',
    categoria: 'ilustracion',
    queEs: 'Una variable local del programa. Puede llevar a un objeto, y nadie avisa cuando cambia.',
    porQue: 'Cambian sin parar, y un aviso en cada cambio saldría muy caro.',
    cita: wilson,
  },
];

const losAvisos: readonly Pieza[] = [
  {
    id: 'avisos',
    padre: null,
    nombre: 'Las dos barreras',
    categoria: 'implementacion',
    queEs: 'Un aviso que el programa da en cada escritura. Basta con uno de los dos.',
    porQue: 'Hacen falta las dos flechas para perder algo, y cada barrera vigila una.',
    cita: wilson,
  },
  {
    id: 'de-insercion',
    padre: 'avisos',
    nombre: 'La de inserción',
    categoria: 'implementacion',
    queEs: 'Pinta de gris el destino de la flecha que se pone. Se llama actualización incremental.',
    porQue: 'Recoge antes lo que muere durante el marcado. Obliga a repasar las raíces al final.',
    cita: dijkstra,
  },
  {
    id: 'de-borrado',
    padre: 'avisos',
    nombre: 'La de borrado',
    categoria: 'implementacion',
    queEs: 'Pinta de gris el destino de la flecha que se va a pisar. Se llama instantánea al inicio.',
    porQue: 'Las raíces se miran una vez. Lo que muere durante el marcado se queda un ciclo más.',
    cita: zgc,
  },
];

const lamina: Lamina = {
  id: 'lam-invariante-tricolor',
  titulo: 'Cómo se pierde un objeto y quién lo impide',
  pregunta: '¿Qué dos cosas tienen que pasar a la vez para perder `c`, y cuál vigila cada barrera?',
  omite: [
    'Las flechas que llegan a `a` y a `b` desde las raíces. No cambian en ningún momento.',
    'Que el recolector puede tener varios hilos buscando a la vez.',
  ],
  fuentes: [dijkstra, wilson, g1, zgc],
  piezas: [...elMonton, ...elPrograma, ...losAvisos],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'variable',
      hacia: 'blanco',
      explicacion: 'Puede ser lo único que lleva a `c`, y al recolector no le llega ningún aviso.',
    },
    {
      tipo: 'necesita',
      desde: 'recolector',
      hacia: 'pendientes',
      explicacion: 'Coge de ahí al siguiente. Cuando no queda ninguno, ha terminado.',
    },
    {
      tipo: 'describe',
      desde: 'pendientes',
      hacia: 'gris',
      explicacion: 'Su ficha está ahí hasta que el recolector lo mire.',
    },
    {
      tipo: 'apunta',
      desde: 'negro',
      hacia: 'blanco',
      explicacion: 'Desde que el programa escribe en `b`. El recolector no lo sabe.',
    },
    {
      tipo: 'necesita',
      desde: 'blanco',
      hacia: 'gris',
      explicacion: 'Era el único camino por el que el recolector iba a llegar.',
    },
    {
      tipo: 'invalida',
      desde: 'la-que-se-pone',
      hacia: 'negro',
      explicacion: 'Dice que `b` está mirado del todo, y ya no es verdad.',
    },
    {
      tipo: 'invalida',
      desde: 'la-que-se-quita',
      hacia: 'gris',
      explicacion: 'Cuando el recolector lo mire, no llevará a ningún sitio.',
    },
    {
      tipo: 'protege',
      desde: 'de-insercion',
      hacia: 'blanco',
      explicacion: 'Lo pinta de gris al ponerlo en `b`.',
    },
    {
      tipo: 'protege',
      desde: 'de-borrado',
      hacia: 'blanco',
      explicacion: 'Lo pinta de gris al quitarlo de `a`.',
    },
    {
      tipo: 'controla',
      desde: 'de-insercion',
      hacia: 'la-que-se-pone',
      explicacion: 'Se ejecuta con cada flecha nueva.',
    },
    {
      tipo: 'controla',
      desde: 'de-borrado',
      hacia: 'la-que-se-quita',
      explicacion: 'Se ejecuta antes de pisar cada flecha.',
    },
  ],
  recorridos: [
    {
      id: 'con-el-programa-quieto',
      titulo: 'Con el programa quieto',
      pasos: [
        {
          pieza: 'pendientes',
          texto: 'A `a` y a `b` se llega desde las raíces, y son los primeros pendientes.',
        },
        { pieza: 'gris', texto: 'El recolector mira `a`, encuentra una flecha y apunta `c`.' },
        { pieza: 'negro', texto: 'Mira `b`, que no lleva a ningún sitio.' },
        { pieza: 'blanco', texto: 'Mira `c`. No queda nada pendiente y los tres se conservan.' },
      ],
    },
    {
      id: 'como-se-pierde',
      titulo: 'Cómo se pierde',
      pasos: [
        { pieza: 'negro', texto: 'El recolector mira `b`, que está vacío, y lo da por terminado.' },
        { pieza: 'la-que-se-pone', texto: 'El programa cuelga `c` de `b`.' },
        { pieza: 'la-que-se-quita', texto: 'Y lo descuelga de `a`.' },
        { pieza: 'gris', texto: 'El recolector mira `a`, que ya no lleva a nadie.' },
        { pieza: 'blanco', texto: 'No queda ningún gris y `c` sigue blanco. Se libera en uso.' },
      ],
    },
    {
      id: 'si-empieza-por-a',
      titulo: 'Si el recolector empieza por `a`',
      pasos: [
        { pieza: 'gris', texto: 'El recolector mira `a`, que todavía lleva a `c`, y lo apunta.' },
        { pieza: 'la-que-se-pone', texto: 'El programa cuelga `c` de `b`.' },
        { pieza: 'la-que-se-quita', texto: 'Y lo descuelga de `a`. Lo apuntado, apuntado se queda.' },
        { pieza: 'negro', texto: 'El recolector mira `b`, y encuentra a `c`, que ya estaba en la bandeja.' },
        { pieza: 'blanco', texto: 'Mira `c` y termina. No se ha perdido nada.' },
      ],
    },
    {
      id: 'solo-se-pone',
      titulo: 'Si solo se pone la nueva',
      pasos: [
        { pieza: 'la-que-se-pone', texto: '`c` cuelga de los dos. Un negro apunta a un blanco.' },
        { pieza: 'gris', texto: 'El recolector mira `a`, encuentra la flecha vieja y apunta `c`.' },
        { pieza: 'blanco', texto: 'Lo mira y lo conserva. La regla se ha roto un rato y no ha pasado nada.' },
      ],
    },
    {
      id: 'solo-se-quita',
      titulo: 'Si solo se quita la vieja',
      pasos: [
        { pieza: 'la-que-se-quita', texto: 'El programa suelta `c`, y nadie más lo tenía. Es basura.' },
        { pieza: 'gris', texto: 'El recolector mira `a`, que ya no lleva a nadie.' },
        { pieza: 'blanco', texto: '`c` sigue blanco y se libera. Esta vez está bien liberado.' },
      ],
    },
    {
      id: 'avisa-la-de-insercion',
      titulo: 'Con la barrera de inserción',
      pasos: [
        { pieza: 'de-insercion', texto: 'Al colgarlo de `b`, `c` se pinta de gris y entra en la bandeja.' },
        { pieza: 'la-que-se-quita', texto: 'Se descuelga de `a` sin avisar a nadie. Ya no importa.' },
        { pieza: 'gris', texto: 'El recolector mira `a`, vacío. Pero la bandeja no se queda vacía.' },
        { pieza: 'blanco', texto: 'Mira `c`, y se conserva.' },
      ],
    },
    {
      id: 'avisa-la-de-borrado',
      titulo: 'Con la barrera de borrado',
      pasos: [
        { pieza: 'la-que-se-pone', texto: 'Al colgarlo de `b` no avisa nadie. Un negro apunta a un blanco.' },
        {
          pieza: 'de-borrado',
          texto: 'Antes de quitarlo de `a`, `c` se pinta de gris y entra en la bandeja.',
        },
        { pieza: 'gris', texto: 'El recolector mira `a`, vacío. Pero la bandeja no se queda vacía.' },
        { pieza: 'blanco', texto: 'Mira `c`, y se conserva.' },
      ],
    },
    {
      id: 'basura-hasta-el-siguiente',
      titulo: 'Basura hasta el ciclo siguiente',
      pasos: [
        { pieza: 'de-borrado', texto: 'El programa suelta `c`, que es ya basura, y la barrera lo pinta.' },
        { pieza: 'blanco', texto: 'El recolector lo mira y lo conserva. Ocupa sitio y no lo usa nadie.' },
        {
          pieza: 'pendientes',
          texto: 'Empieza el ciclo siguiente, y todos vuelven a su color del principio.',
        },
        { pieza: 'blanco', texto: 'Nadie llega a `c`, y ahora sí se libera.' },
      ],
    },
    {
      id: 'por-una-variable',
      titulo: 'Si pasa por una variable',
      pasos: [
        { pieza: 'variable', texto: 'El programa copia la flecha de `a` en la variable `x`.' },
        { pieza: 'la-que-se-quita', texto: 'Y la quita de `a`. La de inserción no tiene nada que avisar.' },
        {
          pieza: 'pendientes',
          texto: 'El recolector mira `a`, y se queda sin pendientes con `c` en blanco.',
        },
        {
          pieza: 'variable',
          texto: 'Antes de acabar, para el programa y repasa sus variables. Ahí está `c`.',
        },
        { pieza: 'blanco', texto: 'Lo mira, y ahora sí ha terminado.' },
      ],
    },
    {
      id: 'se-cuela',
      titulo: 'Si el recolector se cuela',
      pasos: [
        { pieza: 'la-que-se-pone', texto: 'El programa cuelga `c` de `b`. Le falta pintarlo.' },
        { pieza: 'gris', texto: 'El recolector no espera. Mira `a`, que todavía lleva a `c`, y lo apunta.' },
        { pieza: 'de-insercion', texto: 'Ahora pinta el programa. `c` ya estaba en gris.' },
        { pieza: 'blanco', texto: 'Lo mira, y se conserva.' },
      ],
    },
    {
      id: 'nace-en-negro',
      titulo: 'Un objeto que nace en negro',
      pasos: [
        { pieza: 'programa', texto: 'El programa crea `d` y se lo queda en `x`. Nadie lo va a mirar.' },
        { pieza: 'variable', texto: 'Enseguida lo suelta. Es basura.' },
        {
          pieza: 'blanco',
          texto: 'El recolector mira `c` y acaba. `d` está en negro, y se queda hasta el ciclo siguiente.',
        },
      ],
    },
    {
      id: 'nace-en-blanco',
      titulo: 'Un objeto que nace en blanco',
      pasos: [
        { pieza: 'programa', texto: 'El programa crea `d` y se lo queda en `x`.' },
        { pieza: 'variable', texto: 'Enseguida lo suelta. Es basura.' },
        { pieza: 'blanco', texto: 'El recolector mira `c` y acaba. A `d` no lleva ninguna flecha.' },
        { pieza: 'programa', texto: 'Se libera en esta misma vuelta.' },
      ],
    },
    {
      id: 'vuelve-a-gris',
      titulo: 'Si se vuelve a mirar `b`',
      pasos: [
        { pieza: 'de-insercion', texto: 'Al colgarle `c`, es `b` quien se pinta de gris otra vez.' },
        { pieza: 'la-que-se-quita', texto: 'Se descuelga de `a`. `c` sigue blanco.' },
        { pieza: 'gris', texto: 'El recolector mira `a`, vacío.' },
        { pieza: 'negro', texto: 'Vuelve a mirar `b`, y ahora encuentra a `c`.' },
        { pieza: 'blanco', texto: 'Lo mira, y se conserva.' },
      ],
    },
  ],
};

export default lamina;
