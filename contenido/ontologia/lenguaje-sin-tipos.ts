import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lenguaje-sin-tipos',
  nombre: 'lenguaje sin tipos',
  ingles: 'typeless language',
  variantes: ['lenguajes sin tipos', 'typeless language', 'typeless', 'sin tipos'],
  necesidad:
    'En una memoria solo hay bits. Un compilador pequeño puede dejarlo así, y no apuntar en ningún sitio qué representa cada palabra.',
  definicion:
    'Lenguaje en el que todos los valores son de la misma clase, normalmente una [[palabra]] de la máquina. Lo que significa cada uno lo decide el [[operador]] que se le aplica.',
  frontera:
    'Python tiene tipos, aunque no se escriban al declarar una variable. Cada valor lleva el suyo, y sumar un número y un texto da un error. En un lenguaje sin tipos esa suma se hace.',
  falsosAmigos: [
    {
      palabra: 'untyped',
      idioma: 'en',
      aclaracion:
        'Hay autores que llaman así a los lenguajes que comprueban los tipos al ejecutar. En este libro, si se comprueban, los hay.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'tipo', vinculo: 'se-distingue-de', explicacion: 'Es justo lo que le falta.' },
    { termino: 'palabra', vinculo: 'presupone', explicacion: 'Es la única clase de valor que hay.' },
  ],
  citas: [
    { recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf', lugar: 'p. 4' },
    { recurso: '05-1967-richards-bcpl-reference-manual-mac-m-352', lugar: '§3.1' },
  ],
});
