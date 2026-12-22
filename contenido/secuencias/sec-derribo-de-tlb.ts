import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-derribo-de-tlb',
  titulo: 'Un munmap en el núcleo 1 con otro hilo en el núcleo 2',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'hilo-a',
      nombre: 'Hilo A, en el núcleo 1',
      queEs: 'El que llama a munmap. Durante la llamada, este núcleo ejecuta código del sistema operativo.',
      termino: 'hilo',
    },
    {
      id: 'tabla',
      nombre: 'La tabla de páginas',
      queEs: 'Una sola, en la memoria, porque los dos hilos son del mismo proceso.',
      termino: 'tabla-de-paginas',
    },
    {
      id: 'tlb-1',
      nombre: 'TLB del núcleo 1',
      queEs: 'Tiene copia de la traducción porque el hilo A acaba de usar la página.',
      termino: 'tlb',
    },
    {
      id: 'hilo-b',
      nombre: 'Hilo B, en el núcleo 2',
      queEs: 'Otro hilo del mismo proceso, a lo suyo. Quizá no ha tocado nunca esa página.',
      termino: 'hilo',
    },
    {
      id: 'tlb-2',
      nombre: 'TLB del núcleo 2',
      queEs: 'Puede tener copia de la traducción o no tenerla. Desde fuera no hay manera de saberlo.',
      termino: 'tlb',
    },
  ],
  intercambios: [
    {
      id: 'borra',
      de: 'hilo-a',
      a: 'tabla',
      sale: 1,
      llega: 2,
      texto: 'Borra la entrada',
      explicacion:
        'A partir de aquí, quien recorra las tablas ya no encuentra la página. Las copias siguen diciendo lo de antes.',
    },
    {
      id: 'invalida-propia',
      de: 'hilo-a',
      a: 'tlb-1',
      sale: 3,
      llega: 4,
      texto: 'INVLPG',
      explicacion: 'La instrucción borra la copia de este núcleo y de ningún otro.',
    },
    {
      id: 'ipi',
      de: 'hilo-a',
      a: 'hilo-b',
      sale: 5,
      llega: 7,
      texto: 'Interrupción',
      explicacion: 'El núcleo 1 no puede tocar la TLB del 2, así que le pide que lo haga él.',
    },
    {
      id: 'invalida-ajena',
      de: 'hilo-b',
      a: 'tlb-2',
      sale: 9,
      llega: 10,
      texto: 'INVLPG',
      explicacion:
        'Si la copia no estaba, la instrucción no encuentra nada que borrar y se ha perdido el tiempo.',
    },
    {
      id: 'confirma',
      de: 'hilo-b',
      a: 'hilo-a',
      sale: 11,
      llega: 13,
      texto: 'Hecho',
      explicacion: 'Lo apunta en una variable compartida que el núcleo 1 está mirando.',
    },
  ],
  actividades: [
    {
      id: 'trabaja',
      de: 'hilo-b',
      desde: 0,
      hasta: 7,
      texto: 'Su trabajo',
      explicacion: 'Calcula en modo usuario y no sabe nada de lo que hace el otro hilo.',
      espera: false,
    },
    {
      id: 'manejador',
      de: 'hilo-b',
      desde: 7,
      hasta: 12,
      texto: 'Atiende la interrupción',
      explicacion:
        'El procesador entra en modo núcleo, ejecuta el manejador y vuelve al punto exacto en que estaba el hilo.',
      espera: false,
    },
    {
      id: 'sigue',
      de: 'hilo-b',
      desde: 12,
      hasta: 16,
      texto: 'Su trabajo',
      explicacion: 'Continúa sin haberse enterado. Solo ha perdido tiempo.',
      espera: false,
    },
    {
      id: 'espera-a',
      de: 'hilo-a',
      desde: 5,
      hasta: 13,
      texto: 'Espera a todos',
      explicacion:
        'No puede dar el marco a otro hasta estar seguro de que nadie lo va a leer con la traducción vieja. Con más núcleos, espera al más lento.',
      espera: true,
    },
    {
      id: 'libera',
      de: 'hilo-a',
      desde: 13,
      hasta: 15,
      texto: 'Suelta el marco',
      explicacion: 'Ahora sí. El marco puede ser de otra página, incluso de otro proceso.',
      espera: false,
    },
  ],
  citas: [
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.10.5' },
    { recurso: '03-paper-2013-clements-radixvm-2013', lugar: '§2 y §3.3' },
  ],
};

export default secuencia;
