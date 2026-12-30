import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-primera-llamada-a-hypotf',
  titulo: 'Dos llamadas seguidas a `hypotf`',
  unidadDeTiempo: null,
  participantes: [
    { id: 'programa', nombre: 'Tu código', queEs: '`main` y `rapidez`, dentro del ejecutable.' },
    {
      id: 'plt',
      nombre: 'La PLT',
      queEs: 'La parada de `hypotf` y la cabecera, también dentro del ejecutable.',
      termino: 'plt',
    },
    {
      id: 'dinamico',
      nombre: 'Enlazador dinámico',
      queEs: '`ld-linux-x86-64.so.2`, que sigue en el proceso después de arrancar.',
      termino: 'enlazado-dinamico',
    },
    { id: 'libm', nombre: '`libm.so.6`', queEs: 'La biblioteca matemática, donde está `hypotf`.' },
  ],
  intercambios: [
    {
      id: 'primera',
      de: 'programa',
      a: 'plt',
      sale: 1,
      llega: 2,
      texto: 'Salta a `1040`',
      explicacion:
        '`rapidez` termina con un salto a la parada. Es la distancia que escribió el enlazador en su hueco.',
    },
    {
      id: 'pedir',
      de: 'plt',
      a: 'dinamico',
      sale: 5,
      llega: 6,
      texto: 'Busca la número 1',
      explicacion:
        'La cabecera añade a la pila la segunda casilla de la GOT, que dice qué archivo pregunta, y salta a la dirección de la tercera.',
    },
    {
      id: 'ir',
      de: 'dinamico',
      a: 'libm',
      sale: 11,
      llega: 12,
      texto: 'Salta a `hypotf`',
      explicacion:
        'Antes devuelve a su sitio los registros. `hypotf` recibe los mismos argumentos que si la hubieran llamado directamente.',
    },
    {
      id: 'volver',
      de: 'libm',
      a: 'programa',
      sale: 14,
      llega: 15,
      texto: '2,6462',
      explicacion: 'Vuelve a quien hizo el `call`. Ni la parada ni el enlazador dinámico están en la pila.',
    },
    {
      id: 'segunda',
      de: 'programa',
      a: 'plt',
      sale: 18,
      llega: 19,
      texto: 'Salta a `1040`',
      explicacion: 'El código es el mismo. No sabe si es la primera vez.',
    },
    {
      id: 'directa',
      de: 'plt',
      a: 'libm',
      sale: 20,
      llega: 21,
      texto: 'Salta a `hypotf`',
      explicacion:
        'La casilla `4008` ya tiene la dirección buena, y basta la primera instrucción de la parada.',
    },
    {
      id: 'volver-otra-vez',
      de: 'libm',
      a: 'programa',
      sale: 23,
      llega: 24,
      texto: '4,5220',
      explicacion: 'Lo que ha costado de más es un salto y una lectura.',
    },
  ],
  actividades: [
    {
      id: 'rebote',
      de: 'plt',
      desde: 2,
      hasta: 5,
      texto: 'La casilla apunta aquí',
      explicacion:
        'El primer salto cae en la instrucción siguiente. Se guarda un 1 en la pila y se va a la cabecera.',
      espera: false,
    },
    {
      id: 'buscar',
      de: 'dinamico',
      desde: 6,
      hasta: 11,
      texto: 'Busca y apunta',
      explicacion:
        'Mira en la tabla del ejecutable, después en la de `libm.so.6`, y escribe la dirección en la casilla `4008`.',
      espera: false,
    },
    {
      id: 'calcular',
      de: 'libm',
      desde: 12,
      hasta: 14,
      texto: 'Calcula',
      explicacion: 'La raíz de `vx² + vy²`.',
      espera: false,
    },
    {
      id: 'calcular-otra-vez',
      de: 'libm',
      desde: 21,
      hasta: 23,
      texto: 'Calcula',
      explicacion: 'El segundo paso de la partícula, con otra velocidad.',
      espera: false,
    },
  ],
  citas: [
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§5.2, p. 83 a 85' },
    { recurso: '06-2007-taylor-linkers-complete-20-parts', lugar: 'parte 4' },
  ],
};

export default secuencia;
