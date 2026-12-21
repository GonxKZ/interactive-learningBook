import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-acierto-y-fallo-de-tlb',
  titulo: 'La primera lectura de una página y la segunda',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'programa',
      nombre: 'La instrucción',
      queEs: 'Una carga del programa. Lleva una dirección virtual.',
    },
    {
      id: 'tlb',
      nombre: 'La TLB',
      queEs: 'Las traducciones que este núcleo ha usado hace poco.',
      termino: 'tlb',
    },
    {
      id: 'recorredor',
      nombre: 'El circuito que recorre las tablas',
      queEs: 'Una parte de la MMU que solo trabaja cuando la TLB no tiene la traducción.',
      termino: 'recorrido-de-tablas',
    },
    {
      id: 'memoria',
      nombre: 'Las cachés y la RAM',
      queEs: 'Aquí están el dato y también las tablas, que son memoria como cualquier otra.',
    },
  ],
  intercambios: [
    {
      id: 'pide-v0',
      de: 'programa',
      a: 'tlb',
      sale: 1,
      llega: 2,
      texto: 'v[0], página 7',
      explicacion:
        'De la dirección solo se pregunta por el número de página. Los doce bits del desplazamiento no hacen falta para esto.',
    },
    {
      id: 'no-esta',
      de: 'tlb',
      a: 'recorredor',
      sale: 3,
      llega: 4,
      texto: 'No la tengo',
      explicacion:
        'Es el fallo de TLB. La instrucción se queda esperando y nadie avisa al sistema operativo.',
    },
    {
      id: 'lee-1',
      de: 'recorredor',
      a: 'memoria',
      sale: 5,
      llega: 6,
      texto: 'Lee el nivel 4',
      explicacion: 'La raíz está en la dirección que guarda CR3. De aquí sale dónde está la tabla siguiente.',
    },
    {
      id: 'lee-2',
      de: 'recorredor',
      a: 'memoria',
      sale: 7,
      llega: 8,
      texto: 'Lee el nivel 3',
      explicacion:
        'No se puede empezar antes de tener la respuesta anterior, porque la dirección sale de ella.',
    },
    {
      id: 'lee-3',
      de: 'recorredor',
      a: 'memoria',
      sale: 9,
      llega: 10,
      texto: 'Lee el nivel 2',
      explicacion: 'Tercera lectura. Todavía no se ha tocado el dato.',
    },
    {
      id: 'lee-4',
      de: 'recorredor',
      a: 'memoria',
      sale: 11,
      llega: 12,
      texto: 'Lee el nivel 1',
      explicacion: 'Esta entrada ya dice el marco y los permisos de la página 7.',
    },
    {
      id: 'apunta',
      de: 'recorredor',
      a: 'tlb',
      sale: 13,
      llega: 14,
      texto: 'Página 7, marco 52',
      explicacion:
        'La traducción se guarda para la próxima vez. Si la TLB está llena, alguna otra se pierde.',
    },
    {
      id: 'dato-0',
      de: 'tlb',
      a: 'memoria',
      sale: 15,
      llega: 16,
      texto: 'Marco 52, byte 0',
      explicacion: 'La quinta lectura es la que quería el programa.',
    },
    {
      id: 'pide-v1',
      de: 'programa',
      a: 'tlb',
      sale: 19,
      llega: 20,
      texto: 'v[1], página 7',
      explicacion: 'El entero siguiente está cuatro bytes más allá, en la misma página.',
    },
    {
      id: 'dato-1',
      de: 'tlb',
      a: 'memoria',
      sale: 21,
      llega: 22,
      texto: 'Marco 52, byte 4',
      explicacion: 'Acierto. Se hace una sola lectura, y así van a ir las 1022 siguientes.',
    },
  ],
  actividades: [
    {
      id: 'espera',
      de: 'programa',
      desde: 2,
      hasta: 16,
      texto: 'Espera',
      explicacion:
        'El procesador adelanta mientras tanto otras instrucciones que no dependan de esta, como hace con un fallo de caché.',
      espera: true,
    },
    {
      id: 'recorre',
      de: 'recorredor',
      desde: 4,
      hasta: 13,
      texto: 'Recorre las tablas',
      explicacion:
        'Cuatro lecturas en fila. En la práctica casi siempre son menos, porque hay cachés que guardan los niveles de arriba.',
      espera: false,
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-19-vm-tlbs', lugar: '§19.1' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.10.2' },
  ],
};

export default secuencia;
