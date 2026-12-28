import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

/** Tres maneras de devolver un bloque ajeno, una debajo de otra. Los tiempos no están medidos. */
const secuencia: Secuencia = {
  id: 'sec-liberar-desde-otro-hilo',
  titulo: 'Tres maneras de devolver un bloque que pidió otro hilo',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'ajeno',
      nombre: 'Quien libera',
      queEs: 'El hilo consumidor. Tiene en la mano un bloque que no pidió él.',
    },
    {
      id: 'monton',
      nombre: 'El montón del dueño',
      queEs: 'Sus listas, su cerrojo, si lo tiene, y su buzón. Es memoria, y no hace nada por sí sola.',
    },
    {
      id: 'dueno',
      nombre: 'El dueño',
      queEs: 'El hilo productor, que sigue pidiendo bloques todo el rato.',
    },
  ],
  intercambios: [
    {
      id: 'cierra-el-dueno',
      de: 'dueno',
      a: 'monton',
      sale: 1,
      llega: 2,
      texto: 'cierra el cerrojo',
      explicacion:
        'Primera manera, con un cerrojo por arena, como en glibc. El dueño necesita bloques y entra en su arena.',
    },
    {
      id: 'choca',
      de: 'ajeno',
      a: 'monton',
      sale: 2,
      llega: 3,
      texto: 'intenta cerrarlo',
      explicacion: 'El bloque pertenece a esa arena, así que hay que entrar en ella. Está cerrada.',
    },
    {
      id: 'abre-el-dueno',
      de: 'dueno',
      a: 'monton',
      sale: 5,
      llega: 6,
      texto: 'abre',
      explicacion: 'Ya tiene sus bloques. Quien estuviera esperando puede entrar.',
    },
    {
      id: 'devuelve-con-cerrojo',
      de: 'ajeno',
      a: 'monton',
      sale: 6,
      llega: 7,
      texto: 'cierra, devuelve el bloque y abre',
      explicacion: 'Mientras tanto, si el dueño vuelve a necesitar la arena, le toca esperar a él.',
    },
    {
      id: 'al-buzon',
      de: 'ajeno',
      a: 'monton',
      sale: 11,
      llega: 12,
      texto: 'pone el bloque el primero del buzón',
      explicacion:
        'Segunda manera, con un buzón, como en mimalloc. Es una operación atómica sobre una sola palabra. Si otro hilo se adelanta, se repite.',
    },
    {
      id: 'recoge-el-buzon',
      de: 'monton',
      a: 'dueno',
      sale: 14,
      llega: 15,
      texto: 'el buzón entero',
      explicacion:
        'Se ha quedado sin bloques en su lista. Cambia el buzón por uno vacío con una sola operación y se lleva todo lo que había.',
    },
    {
      id: 'el-lote',
      de: 'ajeno',
      a: 'monton',
      sale: 22,
      llega: 23,
      texto: 'manda el lote',
      explicacion:
        'Tercera manera, con lotes, como en snmalloc. La lista ya está enlazada y solo hay que enganchar su principio. Cuesta lo mismo que mandar un bloque.',
    },
    {
      id: 'recoge-el-lote',
      de: 'monton',
      a: 'dueno',
      sale: 25,
      llega: 26,
      texto: 'el lote entero',
      explicacion: 'El dueño mira su cola cuando le conviene y devuelve cada bloque a su sitio.',
    },
  ],
  actividades: [
    {
      id: 'espera',
      de: 'ajeno',
      desde: 3,
      hasta: 6,
      texto: 'espera',
      explicacion: 'No puede hacer nada útil. Si dura mucho, le pide al sistema que lo duerma.',
      espera: true,
    },
    {
      id: 'dentro-de-la-arena',
      de: 'dueno',
      desde: 2,
      hasta: 5,
      texto: 'saca bloques de la arena',
      explicacion: 'Con el cerrojo cerrado nadie más toca las listas de esta arena.',
      espera: false,
    },
    {
      id: 'sigue-pidiendo',
      de: 'dueno',
      desde: 10,
      hasta: 14,
      texto: 'sigue pidiendo de su lista',
      explicacion: 'No se entera de que le han dejado un bloque, y no le hace falta.',
      espera: false,
    },
    {
      id: 'junta',
      de: 'ajeno',
      desde: 18,
      hasta: 22,
      texto: 'junta bloques en una lista propia',
      explicacion: 'Cada bloque que libera lo enlaza con el anterior. Esta memoria solo la toca él.',
      espera: false,
    },
    {
      id: 'sigue-sin-enterarse',
      de: 'dueno',
      desde: 18,
      hasta: 25,
      texto: 'sigue pidiendo de su lista',
      explicacion: 'Con lotes, el otro hilo toca la memoria del dueño muchas menos veces.',
      espera: false,
    },
  ],
  citas: [
    { recurso: '04-paper-2019-leijen-mimalloc-2019', lugar: '§2.4' },
    {
      recurso: '04-especificacion-2025-snmalloc-address-space',
      lugar: '«What Can I Learn from the Pagemap?»',
    },
  ],
};

export default secuencia;
