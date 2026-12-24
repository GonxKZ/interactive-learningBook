import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pagina-sucia',
  nombre: 'página sucia',
  ingles: 'dirty page',
  variantes: [],
  necesidad:
    'Escribir en el disco cada vez que cambia un byte sería lentísimo. Si se deja para después, hay que saber qué páginas faltan por escribir.',
  definicion:
    'Página que se ha cambiado en la memoria y todavía no se ha escrito en el disco. Para reutilizar su marco hay que escribirla antes.',
  frontera:
    'Lo de sucia no quiere decir que esté estropeada. La copia buena es esta, y la del disco se ha quedado vieja.',
  falsosAmigos: [
    {
      palabra: 'lectura sucia',
      idioma: 'es',
      aclaracion:
        'Es otra cosa. Se llama así a leer lo que ha escrito una transacción que aún no ha confirmado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'escritura-diferida',
      vinculo: 'es-un',
      explicacion: 'Es la misma idea que en las cachés del procesador, con páginas en vez de líneas.',
    },
    {
      termino: 'registro-de-escritura-anticipada',
      vinculo: 'presupone',
      explicacion: 'Mientras no se escriba, lo que la salva de un corte de luz es el registro.',
    },
  ],
  citas: [
    { recurso: '16_gui_2024_cmu_15445_06_bufferpool', lugar: 'pp. 3 y 5' },
    {
      recurso: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
      lugar: '§5.3, p. 75',
    },
  ],
});
