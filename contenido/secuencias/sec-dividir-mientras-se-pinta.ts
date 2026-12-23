import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const ABRASH = '15_lib_1997_abrash_graphics_programming_black_book_complete';
const QUAKE = '15_lib_1997_abrash_gpbb_ch70_quake_pvs_and_bsps';

const secuencia: Secuencia = {
  id: 'sec-dividir-mientras-se-pinta',
  titulo: 'Una división mientras se pintan dieciséis píxeles',
  unidadDeTiempo: 'ciclos',
  participantes: [
    {
      id: 'enteros',
      nombre: 'La parte de los enteros',
      queEs:
        'Lee la textura y escribe los píxeles, a pasos iguales en 16.16. Son 7,5 ciclos por píxel con todo contado.',
    },
    {
      id: 'decimales',
      nombre: 'La coma flotante',
      queEs: 'Hace la división que da el punto exacto de la textura al final de cada tramo de 16.',
    },
  ],
  intercambios: [
    {
      id: 'pide',
      de: 'enteros',
      a: 'decimales',
      sale: 0,
      llega: 1,
      texto: 'Divide',
      explicacion:
        'Lanzar la división cuesta un ciclo. A partir de ahí los dos trabajan a la vez, siempre que el bucle de los píxeles no lleve ninguna cuenta con decimales ni ningún `IMUL`.',
    },
    {
      id: 'recoge',
      de: 'decimales',
      a: 'enteros',
      sale: 120,
      llega: 121,
      texto: 'Punto del píxel 32',
      explicacion:
        'El cociente llevaba 80 ciclos esperando. Con él sale el extremo que faltaba del tramo siguiente, y de los dos, el paso.',
    },
    {
      id: 'pide-otra',
      de: 'enteros',
      a: 'decimales',
      sale: 124,
      llega: 125,
      texto: 'Divide',
      explicacion: 'Es la del tramo de después. Siempre se va uno por delante.',
    },
  ],
  actividades: [
    {
      id: 'pinta-1',
      de: 'enteros',
      desde: 1,
      hasta: 120,
      texto: 'Pinta del 0 al 15',
      explicacion:
        'Los dos extremos de este tramo ya se sabían. En medio se avanza a pasos iguales, que no es exacto y no se nota.',
      espera: false,
    },
    {
      id: 'divide-1',
      de: 'decimales',
      desde: 1,
      hasta: 40,
      texto: '1 entre 1/z',
      explicacion: 'Son 39 ciclos con la precisión más alta. Con la de un `float` bastan 19.',
      espera: false,
    },
    {
      id: 'nada',
      de: 'decimales',
      desde: 40,
      hasta: 120,
      texto: 'Nada que hacer',
      explicacion:
        'El cociente está listo y nadie lo ha pedido. Se podría dividir cada 8 píxeles sin que se parara nadie, y habría que calcular el doble de extremos.',
      espera: true,
    },
    {
      id: 'prepara',
      de: 'enteros',
      desde: 121,
      hasta: 124,
      texto: 'Calcula el paso',
      explicacion: 'Resta los dos extremos y corre el resultado cuatro lugares, que es dividir entre 16.',
      espera: false,
    },
    {
      id: 'pinta-2',
      de: 'enteros',
      desde: 125,
      hasta: 150,
      texto: 'Pinta del 16 en adelante',
      explicacion: 'Vuelve a empezar, con el tramo siguiente.',
      espera: false,
    },
    {
      id: 'divide-2',
      de: 'decimales',
      desde: 125,
      hasta: 150,
      texto: '1 entre 1/z',
      explicacion: 'La cuenta del píxel 48.',
      espera: false,
    },
  ],
  citas: [
    { recurso: ABRASH, lugar: 'cap. 63, «Pentium Floating-Point Optimization» y «Projection»' },
    { recurso: QUAKE, lugar: '§ Rasterization' },
  ],
};

export default secuencia;
