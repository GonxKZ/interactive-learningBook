import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'encadenamiento',
  nombre: 'encadenamiento',
  ingles: 'separate chaining',
  variantes: ['encadenamiento separado', 'separate chaining', 'chaining', 'tabla encadenada'],
  necesidad: 'Dos claves pueden querer la misma casilla, y en una casilla solo cabe una cosa.',
  definicion:
    'Manera de resolver las [[colision|colisiones]] en la que cada casilla guarda el principio de una lista con todas las claves que han caído en ella.',
  frontera:
    'Aguanta más claves que casillas y borrar es fácil. A cambio, cada clave necesita su nodo, y llegar a ella es seguir al menos dos punteros.',
  falsosAmigos: [
    {
      palabra: 'closed addressing',
      idioma: 'en',
      aclaracion:
        'Es otro nombre de lo mismo, porque la clave no sale nunca de su casilla. También se le ha llamado «open hashing», que suena a lo contrario de «open addressing» y despista a cualquiera.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se escribe a mano, con un array de punteros y una lista por casilla.' },
    cpp: {
      como: '`std::unordered_map` y sus parientes. La norma habla de casillas con varios elementos, y eso deja poco sitio para otra cosa.',
    },
    java: {
      como: '`HashMap`. Cuando una casilla junta demasiados nodos, cambia su lista por un árbol.',
    },
    python: { noExiste: 'Un `dict` usa direccionamiento abierto.' },
    rust: { noExiste: '`HashMap` usa direccionamiento abierto.' },
    cuda: { noExiste: 'No hay tablas hash en la biblioteca.' },
  },
  vecinos: [
    {
      termino: 'direccionamiento-abierto',
      vinculo: 'alternativa-a',
      explicacion: 'Guarda las claves en el propio array y no necesita nodos.',
    },
    {
      termino: 'factor-de-carga',
      vinculo: 'presupone',
      explicacion: 'Es la longitud media de las listas.',
    },
  ],
  citas: [
    { recurso: 'mit-6006-2020-lec04', lugar: 'p. 3' },
    { recurso: 'morin-ods-2015', lugar: '§5.1, pp. 107 a 109' },
  ],
});
