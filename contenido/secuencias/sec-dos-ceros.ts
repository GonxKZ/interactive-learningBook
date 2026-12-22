import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-dos-ceros',
  titulo: 'Dos escrituras que esperan y dos lecturas que no',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'nucleo-0',
      nombre: 'Núcleo 0',
      queEs: 'Ejecuta `x = 1` y después `r1 = y`.',
    },
    {
      id: 'bufer-0',
      nombre: 'Búfer del núcleo 0',
      queEs:
        'Guarda las escrituras del núcleo 0 que todavía no han llegado a la caché. Solo puede mirarlo él.',
      termino: 'bufer-de-almacenamiento',
    },
    {
      id: 'memoria',
      nombre: 'Las cachés y la memoria',
      queEs:
        'Lo que ven todos los núcleos, mantenido al día por la coherencia. Empieza con `x = 0` e `y = 0`.',
      termino: 'coherencia-de-cache',
    },
    {
      id: 'bufer-1',
      nombre: 'Búfer del núcleo 1',
      queEs: 'Lo mismo, para las escrituras del núcleo 1.',
      termino: 'bufer-de-almacenamiento',
    },
    {
      id: 'nucleo-1',
      nombre: 'Núcleo 1',
      queEs: 'Ejecuta `y = 1` y después `r2 = x`.',
    },
  ],
  intercambios: [
    {
      id: 'escribe-x',
      de: 'nucleo-0',
      a: 'bufer-0',
      sale: 0,
      llega: 1,
      texto: 'x = 1',
      explicacion:
        'La escritura se apunta en el búfer. Para el núcleo 0 ya está hecha y pasa a lo siguiente.',
    },
    {
      id: 'escribe-y',
      de: 'nucleo-1',
      a: 'bufer-1',
      sale: 0,
      llega: 1,
      texto: 'y = 1',
      explicacion: 'El núcleo 1 hace lo mismo con la suya. Ninguno de los dos sabe nada del otro.',
    },
    {
      id: 'lee-y',
      de: 'memoria',
      a: 'nucleo-0',
      sale: 2,
      llega: 4,
      texto: 'y = 0',
      explicacion:
        'El núcleo 0 lee `y`. La respuesta es correcta: en las cachés y en la memoria no ha escrito nadie todavía.',
    },
    {
      id: 'lee-x',
      de: 'memoria',
      a: 'nucleo-1',
      sale: 2,
      llega: 4,
      texto: 'x = 0',
      explicacion: 'El núcleo 1 lee `x` y encuentra otro 0, por el mismo motivo. Ya no hay remedio.',
    },
    {
      id: 'sale-x',
      de: 'bufer-0',
      a: 'memoria',
      sale: 5,
      llega: 6,
      texto: 'x = 1',
      explicacion: 'Llega el permiso para escribir y el 1 pasa a la caché. Desde ahora lo ven todos.',
    },
    {
      id: 'sale-y',
      de: 'bufer-1',
      a: 'memoria',
      sale: 6,
      llega: 7,
      texto: 'y = 1',
      explicacion: 'Lo mismo con `y`. En la memoria quedan dos unos que nadie va a leer.',
    },
  ],
  actividades: [
    {
      id: 'espera-x',
      de: 'bufer-0',
      desde: 1,
      hasta: 5,
      texto: 'x = 1 espera',
      explicacion:
        'El núcleo 0 no tiene permiso para escribir en la línea de `x` y lo ha pedido. Con una barrera, su lectura no empezaría hasta que este rato acabase.',
      espera: true,
    },
    {
      id: 'espera-y',
      de: 'bufer-1',
      desde: 1,
      hasta: 6,
      texto: 'y = 1 espera',
      explicacion: 'La escritura existe y solo la conoce su núcleo.',
      espera: true,
    },
  ],
  citas: [
    { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§4.1, tabla 4.1, p. 40' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§11.2.3.4, ejemplo 11-3' },
  ],
};

export default secuencia;
