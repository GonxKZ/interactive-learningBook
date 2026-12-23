import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-fallo-de-pagina',
  titulo: 'Un programa lee una página que está en el disco',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'programa',
      nombre: 'Programa',
      queEs: 'El que lee la dirección. No se entera de nada de lo que pasa.',
    },
    { id: 'procesador', nombre: 'Procesador', queEs: 'Ejecuta la instrucción y traduce la dirección.' },
    {
      id: 'sistema',
      nombre: 'Sistema operativo',
      queEs: 'Sabe qué páginas tiene cada programa y dónde está cada una.',
    },
    { id: 'disco', nombre: 'Disco', queEs: 'Guarda las páginas que ahora no están en la memoria.' },
  ],
  intercambios: [
    {
      id: 'lee',
      de: 'programa',
      a: 'procesador',
      sale: 0,
      llega: 1,
      texto: 'lee una dirección',
      explicacion:
        'Es una instrucción como otra cualquiera. El programa no sabe que esa página no está en la memoria.',
    },
    {
      id: 'fallo',
      de: 'procesador',
      a: 'sistema',
      sale: 2,
      llega: 3,
      texto: 'fallo de página',
      explicacion:
        'El procesador deja la instrucción a medias, anota la dirección que no ha podido traducir y salta al código del sistema operativo que atiende estos fallos.',
    },
    {
      id: 'pide',
      de: 'sistema',
      a: 'disco',
      sale: 4,
      llega: 5,
      texto: 'trae la página',
      explicacion:
        'La propia tabla de páginas dice en qué sitio del disco está. El sistema pide que la copien en el marco que ha elegido.',
    },
    {
      id: 'llega',
      de: 'disco',
      a: 'sistema',
      sale: 6,
      llega: 7,
      texto: 'ya está copiada',
      explicacion: 'El disco avisa cuando acaba, y el sistema retoma el fallo donde lo dejó.',
    },
    {
      id: 'vuelve',
      de: 'sistema',
      a: 'procesador',
      sale: 8,
      llega: 9,
      texto: 'repite la instrucción',
      explicacion:
        'El sistema devuelve el control a la misma instrucción que falló, no a la siguiente: todavía no ha leído nada.',
    },
    {
      id: 'dato',
      de: 'procesador',
      a: 'programa',
      sale: 10,
      llega: 11,
      texto: 'el dato',
      explicacion:
        'Esta vez la dirección se traduce y la lectura termina. Para el programa solo ha tardado más.',
    },
  ],
  actividades: [
    {
      id: 'busca',
      de: 'procesador',
      desde: 1,
      hasta: 2,
      texto: 'busca la página en la tabla',
      explicacion: 'La entrada de esa página está, pero una marca dice que la página no está en la memoria.',
      espera: false,
    },
    {
      id: 'parado',
      de: 'programa',
      desde: 1,
      hasta: 11,
      texto: 'espera',
      explicacion:
        'El programa se queda parado hasta que tenga su dato. Si el disco es lento, aquí se va casi todo el tiempo.',
      espera: true,
    },
    {
      id: 'marco',
      de: 'sistema',
      desde: 3,
      hasta: 4,
      texto: 'busca un marco libre',
      explicacion:
        'Hace falta un hueco en la memoria donde poner la página. Si no queda ninguno, hay que echar antes otra página.',
      espera: false,
    },
    {
      id: 'copia',
      de: 'disco',
      desde: 5,
      hasta: 6,
      texto: 'lee la página',
      explicacion:
        'Mientras el disco trabaja, el sistema puede dejar el procesador a otro programa que sí tenga algo que hacer.',
      espera: false,
    },
    {
      id: 'apunta',
      de: 'sistema',
      desde: 7,
      hasta: 8,
      texto: 'lo apunta en la tabla',
      explicacion: 'Escribe en qué marco ha quedado la página y cambia la marca: ya está en la memoria.',
      espera: false,
    },
    {
      id: 'repite',
      de: 'procesador',
      desde: 9,
      hasta: 10,
      texto: 'la busca otra vez',
      explicacion: 'Repite la traducción desde el principio. Ahora la marca dice que la página está.',
      espera: false,
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-21-vm-beyondphys', lugar: '§21.3 y fig. 21.3' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.7' },
  ],
};

export default secuencia;
