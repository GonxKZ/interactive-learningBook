import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'transaccion',
  nombre: 'transacción',
  ingles: 'transaction',
  variantes: ['transacciones'],
  necesidad:
    'Un traspaso son dos escrituras. Si el programa se cae entre las dos, o si otro lee las cuentas en ese momento, el dinero no está en ningún sitio.',
  definicion:
    'Grupo de operaciones que se piden juntas y valen como una sola. Termina confirmando, y entonces lo que ha escrito se queda, o abortando, y entonces es como si no hubiera empezado.',
  frontera:
    'Solo puede deshacer lo que ocurre dentro de la base de datos. Un correo enviado se queda enviado. Y cuánto se nota que hay otras a la vez depende del nivel de aislamiento, que casi nunca es el más estricto si no se pide.',
  falsosAmigos: [
    {
      palabra: 'memoria transaccional',
      idioma: 'es',
      aclaracion:
        'Aplica la misma idea a las variables de un programa, dentro del procesador o de una biblioteca. No guarda nada en el disco.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'acid',
      vinculo: 'se-distingue-de',
      explicacion: 'Las cuatro letras son lo que se le pide a una transacción.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_1981_gray_transaction_concept_virtues_limitations',
      lugar: '«What is a transaction?», p. 3',
    },
    { recurso: '16_gui_2024_cmu_15445_16_concurrencycontrol', lugar: '§2, p. 1' },
  ],
});
