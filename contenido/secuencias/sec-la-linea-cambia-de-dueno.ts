import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-la-linea-cambia-de-dueno',
  titulo: 'La línea de los dos contadores cambia de dueño',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'nucleo-0',
      nombre: 'Caché del núcleo 0',
      queEs: 'Tiene la línea en M, con `a = 41` y `b = 0`. Ha sumado en `a` sin contárselo a nadie.',
    },
    {
      id: 'bus',
      nombre: 'El bus',
      queEs: 'Transmite las peticiones de una en una y todas las cachés las oyen en el mismo orden.',
    },
    {
      id: 'nucleo-1',
      nombre: 'Caché del núcleo 1',
      queEs: 'Tiene la línea en I. Su núcleo quiere sumar en `b`, que está en esa misma línea.',
    },
    {
      id: 'memoria',
      nombre: 'La memoria',
      queEs: 'La L3 o la memoria principal. Su copia dice `a = 0`, atrasada.',
    },
  ],
  intercambios: [
    {
      id: 'pide',
      de: 'nucleo-1',
      a: 'bus',
      sale: 1,
      llega: 2,
      texto: 'GetM',
      explicacion:
        'El núcleo 1 pide la línea entera para escribir. No puede pedir solo `b`, porque el permiso se da por líneas.',
    },
    {
      id: 'oye-el-0',
      de: 'bus',
      a: 'nucleo-0',
      sale: 3,
      llega: 4,
      texto: 'GetM del 1',
      explicacion:
        'El núcleo 0 oye la petición y encuentra la línea en M. Es el único que tiene los datos buenos, así que le toca contestar.',
    },
    {
      id: 'oye-la-memoria',
      de: 'bus',
      a: 'memoria',
      sale: 3,
      llega: 4,
      texto: 'GetM del 1',
      explicacion:
        'La memoria oye lo mismo y calla, porque sabe que algún núcleo tiene la línea modificada. Si contestara ella, el núcleo 1 recibiría `a = 0`.',
    },
    {
      id: 'manda-la-linea',
      de: 'nucleo-0',
      a: 'nucleo-1',
      sale: 5,
      llega: 7,
      texto: 'a = 41, b = 0',
      explicacion:
        'La línea va de una caché a la otra con sus 64 bytes. El núcleo 0 se queda sin permiso y pasa a I. El 41 viaja con ella, aunque al núcleo 1 no le interese.',
    },
  ],
  actividades: [
    {
      id: 'suma-el-0',
      de: 'nucleo-0',
      desde: 0,
      hasta: 4,
      texto: 'Suma en a',
      explicacion: 'Mientras tenga la línea en M, sus sumas no usan el bus.',
      espera: false,
    },
    {
      id: 'espera-el-1',
      de: 'nucleo-1',
      desde: 2,
      hasta: 7,
      texto: 'Espera la línea',
      explicacion:
        'La caché no puede escribir todavía. El núcleo puede seguir adelante si le caben las escrituras en su cola.',
      espera: true,
    },
    {
      id: 'suma-el-1',
      de: 'nucleo-1',
      desde: 7,
      hasta: 10,
      texto: 'Suma en b',
      explicacion:
        'Ya tiene la línea en M, con el 41 de `a` dentro. Suma en `b` sobre la copia buena y no se pierde nada.',
      espera: false,
    },
    {
      id: 'sin-permiso-el-0',
      de: 'nucleo-0',
      desde: 5,
      hasta: 10,
      texto: 'Se ha quedado en I',
      explicacion:
        'Para volver a sumar en `a` tendrá que pedir la línea, y todo esto ocurrirá otra vez al revés.',
      espera: true,
    },
  ],
  citas: [{ recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§7.2.1, figura 7.1, y tabla 7.5' }],
};

export default secuencia;
