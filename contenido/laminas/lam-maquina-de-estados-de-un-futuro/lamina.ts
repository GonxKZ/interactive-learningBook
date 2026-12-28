import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const rfc: Cita = { recurso: '10-2018-rfc-2394-async-await', lugar: '«Async functions»' };
const boats: Cita = { recurso: '10-2024-without-boats-pin', lugar: '«Requirements»' };

const piezas: readonly Pieza[] = [
  {
    id: 'futuro',
    padre: null,
    nombre: 'El futuro de `espera()`',
    categoria: 'implementacion',
    queEs: '120 bytes, con rustc 1.98.1 en x86-64.',
    porQue: 'Tiene que caber lo que guarda el estado que más guarda.',
    termino: 'futuro',
    cita: rfc,
  },
  {
    id: 'estado',
    padre: 'futuro',
    nombre: 'El byte 117',
    categoria: 'implementacion',
    queEs: 'Un número que dice en qué estado se quedó.',
    porQue: '`poll` empieza siempre por el principio, y con él sabe adónde saltar.',
    sinElla: 'Cada pregunta empezaría la función otra vez.',
  },
  {
    id: 'sin-empezar',
    padre: 'futuro',
    nombre: 'Sin empezar',
    categoria: 'implementacion',
    queEs: 'El estado 0. Guarda los parámetros, y esta función no tiene ninguno.',
    porQue: 'Llamar a la función solo hace el valor. Todavía no se ha ejecutado nada.',
    cita: rfc,
  },
  {
    id: 'en-la-espera',
    padre: 'futuro',
    nombre: 'Parada en el `await`',
    categoria: 'implementacion',
    queEs: 'El estado 3. Ocupa 117 bytes.',
    porQue: 'Aquí están las variables que hacen falta después.',
    cita: boats,
  },
  {
    id: 'trozo',
    padre: 'en-la-espera',
    nombre: '`trozo`',
    categoria: 'implementacion',
    queEs: 'Bytes 0 a 15. Una dirección y una longitud, 10.',
    porQue: 'Se usa después de la espera, para leer el primer byte.',
  },
  {
    id: 'datos',
    padre: 'en-la-espera',
    nombre: '`datos`',
    categoria: 'implementacion',
    queEs: 'Bytes 16 a 115. Los cien sietes.',
    porQue: 'No se nombran más, pero `trozo` los señala.',
    sinElla: '`trozo` apuntaría a algo que ya no existe.',
  },
  {
    id: 'esperado',
    padre: 'en-la-espera',
    nombre: 'La espera',
    categoria: 'implementacion',
    queEs: 'Byte 116. El futuro al que se está esperando, entero.',
    porQue: 'Cada vez que le pregunten a este, él le preguntará al otro.',
  },
  {
    id: 'acabada',
    padre: 'futuro',
    nombre: 'Acabada',
    categoria: 'implementacion',
    queEs: 'El estado 1, y hay otro, el 2, para cuando acaba con un pánico. No guardan nada.',
    porQue: 'Si alguien vuelve a preguntar, el programa se para con un mensaje.',
  },
  {
    id: 'relleno',
    padre: 'futuro',
    nombre: 'Relleno',
    categoria: 'implementacion',
    queEs: 'Los dos últimos bytes, 118 y 119.',
    porQue: 'La dirección de `trozo` tiene que empezar en un múltiplo de 8, y el tamaño también lo es.',
  },
];

const lamina: Lamina = {
  id: 'lam-maquina-de-estados-de-un-futuro',
  titulo: 'Lo que guarda una función `async` parada',
  pregunta: '¿Qué hay en los 120 bytes de este futuro, y qué dirección lleva dentro?',
  omite: [
    'El orden de los campos lo elige el compilador, y puede cambiar con la versión.',
    'Con más de un `await` hay más estados, y los que no coinciden en el tiempo comparten sitio.',
  ],
  fuentes: [rfc, boats],
  piezas,
  relaciones: [
    {
      tipo: 'controla',
      desde: 'estado',
      hacia: 'en-la-espera',
      explicacion: 'Con un 3, `poll` sigue por aquí.',
    },
    { tipo: 'controla', desde: 'estado', hacia: 'sin-empezar', explicacion: 'Con un 0, empieza la función.' },
    {
      tipo: 'controla',
      desde: 'estado',
      hacia: 'acabada',
      explicacion: 'Con un 1 o un 2 no hay por dónde seguir.',
    },
    {
      tipo: 'apunta',
      desde: 'trozo',
      hacia: 'datos',
      explicacion:
        'Lleva la dirección de `datos[10]`, que está 26 bytes más allá del principio de este mismo futuro.',
    },
    {
      tipo: 'controla',
      desde: 'esperado',
      hacia: 'estado',
      explicacion: 'Mientras él diga que no, el estado sigue siendo 3.',
    },
    {
      tipo: 'protege',
      desde: 'relleno',
      hacia: 'trozo',
      explicacion: 'Mantiene alineado al siguiente, si hay varios seguidos.',
    },
  ],
  recorridos: [
    {
      id: 'dos-preguntas',
      titulo: 'Dos preguntas',
      pasos: [
        { pieza: 'sin-empezar', texto: 'La función se ha llamado y no se ha ejecutado nada.' },
        { pieza: 'datos', texto: 'Con la primera pregunta se escriben los cien números.' },
        { pieza: 'trozo', texto: 'Se guarda la dirección de uno de ellos.' },
        { pieza: 'estado', texto: 'Se apunta un 3 y se contesta que todavía no.' },
        { pieza: 'esperado', texto: 'Con la segunda, se le pregunta a él primero.' },
        { pieza: 'acabada', texto: 'Se lee el número y se contesta que ya está.' },
      ],
    },
  ],
};

export default lamina;
