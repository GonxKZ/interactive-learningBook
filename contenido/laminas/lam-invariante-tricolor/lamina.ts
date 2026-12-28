import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const dijkstra: Cita = {
  recurso: '09-1975-dijkstra-et-al-ewd520-on-the-fly-gc',
  lugar: 'EWD520-3 a EWD520-5',
};
const wilson: Cita = {
  recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques',
  lugar: '§3.2 y §3.3, pp. 18 a 22',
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
    id: 'negro',
    padre: 'monton',
    nombre: '`b`, negro',
    categoria: 'ilustracion',
    queEs: 'Alcanzado y mirado. El recolector no piensa volver.',
    porQue: 'Si volviera a los que ya ha mirado, no se sabría cuándo acaba.',
    cita: dijkstra,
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
    id: 'blanco',
    padre: 'monton',
    nombre: '`c`, blanco',
    categoria: 'ilustracion',
    queEs: 'Aún no se ha llegado a él. Si al final sigue así, se libera.',
    porQue: 'Aquí el programa lo está usando, y lo que le pase depende de las dos flechas.',
    cita: dijkstra,
  },
];

const lasFlechas: readonly Pieza[] = [
  {
    id: 'flechas',
    padre: null,
    nombre: 'Lo que hace el programa',
    categoria: 'ilustracion',
    queEs: 'Dos escrituras seguidas, que pasan `c` de `a` a `b`.',
    porQue: 'Con una sola de las dos no se pierde nada.',
  },
  {
    id: 'la-que-se-pone',
    padre: 'flechas',
    nombre: 'La flecha nueva, de `b` a `c`',
    categoria: 'ilustracion',
    queEs: 'Sale de un negro y llega a un blanco. Es la que prohíbe la regla.',
    porQue: 'El recolector no la va a ver, porque ya ha pasado por `b`.',
    cita: dijkstra,
  },
  {
    id: 'la-que-se-quita',
    padre: 'flechas',
    nombre: 'La flecha vieja, de `a` a `c`',
    categoria: 'ilustracion',
    queEs: 'El camino por el que el recolector iba a llegar a `c`.',
    porQue: 'Si se queda, `c` se marca al mirar `a`, y la otra flecha da igual.',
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
    cita: wilson,
  },
];

const lamina: Lamina = {
  id: 'lam-invariante-tricolor',
  titulo: 'Cómo se pierde un objeto y quién lo impide',
  pregunta: '¿Qué dos cosas tienen que pasar a la vez para perder `c`, y cuál vigila cada barrera?',
  omite: [
    'Las variables locales, que no avisan y son raíces.',
    'La barrera que devuelve a gris el objeto cambiado en lugar de pintar el destino.',
  ],
  fuentes: [dijkstra, wilson],
  piezas: [...elMonton, ...lasFlechas, ...losAvisos],
  relaciones: [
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
      id: 'como-se-evita',
      titulo: 'Dónde se corta',
      pasos: [
        { pieza: 'de-insercion', texto: 'Una avisa en el segundo paso.' },
        { pieza: 'de-borrado', texto: 'La otra, en el tercero. Cualquiera de las dos llega a tiempo.' },
      ],
    },
  ],
};

export default lamina;
