import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

/** Una lectura que encuentra abierta la fila de otro. Tiempos redondeados de la tabla 1 de Kim y otros (2012). */
const secuencia: Secuencia = {
  id: 'sec-lectura-con-conflicto',
  titulo: 'Leer una línea cuando está abierta la fila de otro',
  unidadDeTiempo: 'ns',
  participantes: [
    {
      id: 'cache',
      nombre: 'Última caché',
      queEs: 'Ha fallado y necesita una línea de 64 bytes.',
      termino: 'cache',
    },
    {
      id: 'controlador',
      nombre: 'Controlador de memoria',
      queEs: 'Lleva la cuenta de qué fila hay abierta en cada banco y de cuánto falta para poder tocarla.',
    },
    {
      id: 'banco',
      nombre: 'Banco',
      queEs: 'Tiene abierta la fila que pidió la lectura anterior.',
      termino: 'banco-de-memoria',
    },
  ],
  intercambios: [
    {
      id: 'pide',
      de: 'cache',
      a: 'controlador',
      sale: 0,
      llega: 1,
      texto: 'La línea que falta',
      explicacion: 'Va con su dirección física. El controlador la parte en banco, fila y columna.',
    },
    {
      id: 'cierra',
      de: 'controlador',
      a: 'banco',
      sale: 1,
      llega: 2,
      texto: 'Cierra (PRECHARGE)',
      explicacion: 'En el banco hay otra fila. Hasta que no se cierre no se puede abrir la que hace falta.',
    },
    {
      id: 'abre',
      de: 'controlador',
      a: 'banco',
      sale: 16,
      llega: 17,
      texto: 'Abre la fila (ACTIVATE)',
      explicacion: 'Ha esperado `tRP`, unos 15 ns, a que las líneas de bit vuelvan a media tensión.',
    },
    {
      id: 'lee',
      de: 'controlador',
      a: 'banco',
      sale: 31,
      llega: 32,
      texto: 'Lee la columna (READ)',
      explicacion:
        'Ha esperado `tRCD`, otros 15 ns, a que los amplificadores tengan la fila. No hace falta que las celdas hayan recuperado ya su carga.',
    },
    {
      id: 'datos',
      de: 'banco',
      a: 'controlador',
      sale: 47,
      llega: 52,
      texto: 'Los 64 bytes, en ocho viajes',
      explicacion:
        'Han pasado `CL`, 15 ns más. Los ocho viajes caben en 5 ns, y por eso una línea entera cuesta casi lo mismo que un byte.',
    },
    {
      id: 'entrega',
      de: 'controlador',
      a: 'cache',
      sale: 52,
      llega: 53,
      texto: 'La línea',
      explicacion: 'La fila se queda abierta, por si la siguiente petición cae en ella.',
    },
  ],
  actividades: [
    {
      id: 'espera-cache',
      de: 'cache',
      desde: 0,
      hasta: 53,
      texto: 'Espera',
      explicacion: 'Mientras tanto puede pedir otras líneas. Las que caigan en otros bancos se adelantan.',
      espera: true,
    },
    {
      id: 'cerrando',
      de: 'banco',
      desde: 2,
      hasta: 17,
      texto: 'Cierra la fila (tRP)',
      explicacion:
        'Los transistores de la fila cortan el paso y las líneas de bit se llevan otra vez a media tensión.',
      espera: false,
    },
    {
      id: 'abriendo',
      de: 'banco',
      desde: 17,
      hasta: 32,
      texto: 'Abre la fila nueva (tRCD)',
      explicacion:
        'Las celdas reparten su carga con las líneas de bit, y los amplificadores deciden si en cada una había un 1 o un 0.',
      espera: false,
    },
    {
      id: 'buscando',
      de: 'banco',
      desde: 32,
      hasta: 47,
      texto: 'Saca la columna (CL)',
      explicacion:
        'Elige los bits pedidos del búfer de fila y los lleva hasta las patas del chip. Al mismo tiempo, las celdas de la fila siguen llenándose.',
      espera: false,
    },
  ],
  citas: [
    { recurso: 'kim-mutlu-2012-salp-dram', lugar: '§2.1 y tabla 1, p. 3' },
    { recurso: 'drepper-2007-memory', lugar: '§2.2.1 y §2.2.2, pp. 8-9' },
  ],
};

export default secuencia;
