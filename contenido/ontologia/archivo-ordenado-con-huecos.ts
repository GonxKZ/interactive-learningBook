import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'archivo-ordenado-con-huecos',
  nombre: 'archivo ordenado con huecos',
  ingles: 'packed-memory array, ordered file',
  variantes: [
    'archivos ordenados con huecos',
    'array ordenado con huecos',
    'packed-memory array',
    'ordered file maintenance',
  ],
  necesidad:
    'Se quieren tener muchos elementos en orden y seguidos en la memoria, y poder meter uno en medio sin correr la mitad del array.',
  definicion:
    'Array en el que los elementos van en orden y entre ellos quedan casillas libres. Al meter uno se reparte de nuevo la ventana más pequeña que todavía tenga sitio, y cuanto mayor es la ventana, menos llena se admite.',
  frontera:
    'Recorrerlo es casi como recorrer un array. Buscar en él no es barato, y por eso suele llevar encima un árbol. Una inserción suelta puede moverlo casi todo. Lo que está acotado es la media.',
  falsosAmigos: [
    {
      palabra: 'archivo',
      idioma: 'es',
      aclaracion: 'Viene de cuando los datos estaban en un disco. Puede estar en la memoria.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'algoritmo-que-no-conoce-la-cache',
      vinculo: 'parte-de',
      explicacion: 'Es donde guardan sus elementos los árboles B que no conocen la caché.',
    },
  ],
  citas: [{ recurso: 'mit-6851-lec8', lugar: 'p. 1' }],
});
