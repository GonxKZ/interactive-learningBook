import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'copia-de-caminos',
  nombre: 'copia de caminos',
  ingles: 'path copying',
  variantes: ['copiar el camino', 'path copying'],
  necesidad:
    'Se quiere conservar un árbol tal como estaba y tener además otro con una clave más. Copiarlo entero cada vez cuesta una barbaridad.',
  definicion:
    'Manera de cambiar un árbol sin tocar el que había. Se copian los nodos que van de la raíz al sitio del cambio, y los nuevos señalan a las ramas viejas que no han cambiado. Cada raíz es una versión.',
  frontera:
    'Funciona si los nodos no guardan la dirección de su padre. Con ella habría que copiar también los hijos, y los hijos de los hijos, hasta el árbol entero. Y solo libera memoria quien sepa que ninguna versión usa ya un nodo.',
  falsosAmigos: [
    {
      palabra: 'copia superficial',
      idioma: 'es',
      aclaracion: 'Duplica un objeto y comparte todo lo demás. Aquí se duplica un camino entero.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arbol-binario-de-busqueda',
      vinculo: 'presupone',
      explicacion: 'El camino es el mismo que recorre una búsqueda.',
    },
  ],
  citas: [{ recurso: 'mit-6851-lec1', lugar: 'p. 9' }],
});
