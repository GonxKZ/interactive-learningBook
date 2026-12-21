import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'celda-sram',
  nombre: 'celda SRAM',
  ingles: 'SRAM cell',
  variantes: ['celdas SRAM', 'SRAM', 'celda de seis transistores', 'celda 6T'],
  necesidad:
    'Un biestable por flanco gasta más de treinta transistores por bit. Para guardar millones de bits al lado de un núcleo hace falta algo mucho más pequeño e igual de rápido.',
  definicion:
    'Circuito que guarda un bit en dos inversores cruzados, cuatro transistores, y que se conecta con el exterior a través de otros dos. SRAM son las siglas inglesas de memoria estática de acceso aleatorio.',
  frontera:
    '«Estática» quiere decir que el bit se conserva sin que nadie lo repase, pero solo mientras haya alimentación. La celda de seis transistores es la corriente y no la única. Las hay con más, por ejemplo para leer y escribir a la vez, y con cuatro.',
  falsosAmigos: [
    {
      palabra: 'estática',
      idioma: 'es',
      aclaracion:
        'No tiene que ver con las variables `static` ni con que el contenido no cambie. Se opone a la memoria dinámica, la DRAM, que se vacía sola y hay que recargar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'biestable',
      vinculo: 'es-un',
      explicacion:
        'Tiene dos estados estables y se puede llevar a cualquiera, aunque para escribir en ella haya que vencer a sus propios transistores.',
    },
    {
      termino: 'dram',
      vinculo: 'se-distingue-de',
      explicacion:
        'La DRAM guarda el bit como carga en un condensador y le basta un transistor, a cambio de ser más lenta y de necesitar que la recarguen.',
    },
  ],
  citas: [
    { recurso: 'drepper-2007-memory', lugar: '§2.1.1, p. 5' },
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§9.1.1, p. 236' },
  ],
});
