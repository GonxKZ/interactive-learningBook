import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'vptr',
  nombre: 'vptr',
  ingles: 'virtual pointer',
  variantes: [
    'puntero oculto a la tabla',
    'puntero a la vtable',
    'vfptr',
    'virtual pointer',
    'vtable pointer',
  ],
  necesidad:
    'Al llamar a una función virtual solo se tiene la dirección del objeto. Desde ahí hay que poder llegar a la tabla de su clase.',
  definicion:
    'Puntero que el compilador pone en cada objeto con funciones virtuales, casi siempre al principio, y que señala a la tabla de su clase.',
  frontera:
    'No es un miembro que se pueda nombrar, y ocupa sitio como si lo fuera, 8 bytes en una máquina de 64 bits. Lo escribe el constructor de cada clase, así que cambia mientras el objeto se construye.',
  falsosAmigos: [
    { palabra: '`this`', idioma: 'es', aclaracion: 'Es la dirección del objeto. El vptr está dentro de él.' },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'vtable', vinculo: 'se-distingue-de', explicacion: 'Es la tabla, que está una sola vez.' },
    { termino: 'objeto', vinculo: 'parte-de', explicacion: 'Son sus primeros bytes.' },
  ],
  citas: [
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§2.4 y §2.5.2' },
    { recurso: '07-paper-2005-stroustrup-machine-model', lugar: 'p. 5' },
  ],
});
