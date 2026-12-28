import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'optimizador-de-binarios',
  nombre: 'optimizador de binarios',
  ingles: 'binary optimizer',
  variantes: [
    'optimizadores de binarios',
    'optimizador posterior al enlazado',
    'post-link optimizer',
    'BOLT',
  ],
  necesidad:
    'Las muestras que se toman de un programa en marcha hablan de direcciones del ejecutable. Al llevarlas de vuelta al código fuente se mezclan las de las copias de una misma función.',
  definicion:
    'Una herramienta que recibe un ejecutable ya enlazado y un perfil, y lo escribe otra vez con el código máquina en otro orden, para que lo que se ejecuta seguido esté junto.',
  frontera:
    'Llega cuando ya no hay tipos ni variables, solo instrucciones. Se le da bien ordenar bloques y funciones, y muy poco lo que un compilador hace antes, como vectorizar un bucle.',
  falsosAmigos: [
    {
      palabra: 'strip',
      idioma: 'en',
      aclaracion: 'Quita del ejecutable los símbolos y la información de depuración. El código no lo toca.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'optimizacion-guiada-por-perfil',
      vinculo: 'es-un',
      explicacion: 'También trabaja con un perfil, y lo usa después de enlazar en lugar de al compilar.',
    },
    {
      termino: 'bloque-basico',
      vinculo: 'presupone',
      explicacion: 'Es el trozo más pequeño que cambia de sitio.',
    },
  ],
  citas: [
    { recurso: 'panchenko-2019-bolt', lugar: '§1 y §2.2, págs. 1 a 3' },
    { recurso: 'llvm-2026-bolt-readme', lugar: '«Step 3»' },
  ],
});
