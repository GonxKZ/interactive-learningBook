import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'codigo-independiente-de-la-posicion',
  nombre: 'código independiente de la posición',
  ingles: 'position-independent code',
  variantes: ['PIC', 'independiente de la posición', 'position independent code'],
  necesidad:
    'Una biblioteca compartida cae en una dirección distinta en cada proceso. Si sus instrucciones llevaran direcciones escritas, habría que corregirlas en cada uno, y dejarían de poder compartirse.',
  definicion:
    'Código que funciona sin cambiar un byte en cualquier dirección en que se cargue. Llega a lo suyo por distancias y a lo de fuera por una tabla de direcciones, la [[got|GOT]], que está en los datos.',
  frontera:
    'Los datos sí hay que corregirlos. Una variable que empieza apuntando a otra lleva dentro una dirección completa, y esa la escribe el enlazador dinámico. Y no todo el código de este tipo sirve para una biblioteca. El de `-fpie` da por hecho que está en el ejecutable.',
  falsosAmigos: [
    { palabra: 'PIE', idioma: 'en', aclaracion: 'Es un ejecutable hecho con código así. PIC es el código.' },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'got',
      vinculo: 'se-implementa-con',
      explicacion: 'Guarda las direcciones que no se pueden sustituir por una distancia.',
    },
    {
      termino: 'biblioteca-compartida',
      vinculo: 'presupone',
      explicacion: 'Nació para ellas. Los ejecutables lo adoptaron después, por seguridad.',
    },
  ],
  citas: [
    { recurso: '06-2007-taylor-linkers-complete-20-parts', lugar: 'parte 4' },
    { recurso: '06-2026-gcc-using-gnu-compiler-collection', lugar: '§3.18, «-fpic» y «-fpie»' },
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§5.2' },
  ],
});
