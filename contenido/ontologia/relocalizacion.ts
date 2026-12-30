import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'relocalizacion',
  nombre: 'relocalización',
  ingles: 'relocation',
  variantes: ['relocalizaciones', 'reubicación', 'relocation entry'],
  necesidad:
    'Una instrucción que salta a una función necesita saber dónde está, y al compilar todavía no se sabe. Hay que dejar el sitio y apuntar qué va en él.',
  definicion:
    'Nota que acompaña a un hueco del código o de los datos. Dice dónde está el hueco, de qué [[simbolo|símbolo]] depende, qué cuenta hay que hacer con su [[direccion|dirección]] y qué número se le suma.',
  frontera:
    'Es una orden de escribir una vez, y en el ejecutable normal casi todas han desaparecido ya. No se hace nada con ella cada vez que se ejecuta la instrucción. Las que se quedan son las que solo se pueden resolver al cargar el programa.',
  falsosAmigos: [
    {
      palabra: 'reubicar',
      idioma: 'es',
      aclaracion:
        'Hacer crecer un array dinámico también lo cambia de sitio. Eso mueve datos mientras el programa corre, y aquí se rellena un hueco antes.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'archivo-objeto',
      vinculo: 'parte-de',
      explicacion: 'Van en secciones propias, `.rela.text` para los huecos de `.text`.',
    },
    {
      termino: 'simbolo',
      vinculo: 'presupone',
      explicacion: 'La nota no lleva el nombre. Lleva el número de su entrada en la tabla.',
    },
    {
      termino: 'cargador',
      vinculo: 'se-distingue-de',
      explicacion:
        'El cargador y el enlazador dinámico resuelven las que dependen de dónde se haya cargado cada biblioteca. Las demás ya estaban resueltas.',
    },
  ],
  citas: [
    { recurso: '06-1998-elf64-object-file-format-v1-5', lugar: '§7, p. 11 y 12' },
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§4.4.1, p. 72 a 74' },
  ],
});
