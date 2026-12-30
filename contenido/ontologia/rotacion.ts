import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rotacion',
  nombre: 'rotación',
  ingles: 'rotation',
  variantes: ['rotaciones', 'rotación simple', 'rotación doble', 'tree rotation'],
  necesidad:
    'Un árbol de búsqueda puede quedarse muy largo por un lado. Hay que cambiarle la forma sin estropear el orden de las claves.',
  definicion:
    'Cambio en un [[arbol-binario-de-busqueda|árbol de búsqueda]] que sube un nodo al sitio de su padre y baja al padre un nivel. Lo que colgaba entre los dos pasa de uno a otro, y el orden de las claves no cambia.',
  frontera:
    'Mueve tres punteros y ninguna clave. Una sola no equilibra nada por sí misma, porque quien decide cuándo y dónde hacerla es la regla de cada árbol.',
  falsosAmigos: [
    {
      palabra: 'rotación de bits',
      idioma: 'es',
      aclaracion:
        'Desplazar los bits de un número metiendo por un lado los que salen por el otro. No tiene que ver.',
    },
    {
      palabra: 'rotar un array',
      idioma: 'es',
      aclaracion:
        'Mover todos los elementos el mismo número de sitios, y los que se salen vuelven a entrar por el otro lado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arbol-binario-de-busqueda',
      vinculo: 'presupone',
      explicacion: 'Lo que conserva es su orden.',
    },
  ],
  citas: [{ recurso: 'mit-6006-2020-lec07', lugar: 'p. 2' }],
});
