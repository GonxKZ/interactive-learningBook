import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'got',
  nombre: 'GOT',
  ingles: 'global offset table',
  variantes: ['tabla global de desplazamientos', 'tabla de desplazamientos globales', 'global offset table'],
  necesidad:
    'El código no puede llevar escrita la dirección de lo que está en otro archivo, porque es distinta en cada proceso y las páginas del código se comparten.',
  definicion:
    'Tabla de direcciones que lleva en sus datos cada ejecutable y cada [[biblioteca-compartida|biblioteca compartida]]. El código sabe a qué distancia está cada casilla, y el enlazador dinámico escribe en ella la dirección de verdad.',
  frontera:
    'También pasan por ella cosas del propio archivo, si están visibles, porque otro podría sustituirlas. Y no guarda valores. Para leer una variable hay que leer dos veces, la casilla y la variable.',
  falsosAmigos: [
    {
      palabra: 'offset',
      idioma: 'en',
      aclaracion:
        'El nombre habla de desplazamientos, y lo que hay en las casillas son direcciones completas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'plt',
      vinculo: 'se-distingue-de',
      explicacion: 'La PLT es código. Cada una de sus paradas salta a lo que diga una casilla de la GOT.',
    },
    {
      termino: 'enlazado-dinamico',
      vinculo: 'presupone',
      explicacion: 'Quien la rellena es el enlazador dinámico.',
    },
  ],
  citas: [
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§5.2, p. 82' },
    { recurso: '06-2021-maskray-all-about-got', lugar: '«Global Offset Table»' },
  ],
});
