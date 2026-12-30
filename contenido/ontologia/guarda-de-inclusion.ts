import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'guarda-de-inclusion',
  nombre: 'guarda de inclusión',
  ingles: 'include guard',
  variantes: ['guardas de inclusión', 'guarda', 'guardas', 'header guard'],
  necesidad:
    'Una [[cabecera]] puede llegar a la misma unidad por dos caminos sin que nadie lo haya pedido, y hay cosas que no se pueden definir dos veces.',
  definicion:
    'Tres líneas que envuelven una cabecera entera. `#ifndef` mira si existe cierta [[macro]], `#define` la crea y `#endif` cierra. La primera vez se lee todo, y las siguientes no queda nada.',
  frontera:
    'Vale para una [[unidad-de-traduccion|unidad de traducción]]. En la siguiente, la macro no existe y la cabecera entra otra vez. Por eso no evita que una variable definida en ella salga repetida al enlazar.',
  falsosAmigos: [
    {
      palabra: 'guarda de ámbito',
      idioma: 'es',
      aclaracion:
        'En C++ es un objeto que hace algo al salir de un bloque, como soltar un cerrojo. Trabaja mientras el programa corre.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con `#ifndef`, `#define` y `#endif`. Los compiladores suelen admitir también `#pragma once`, que no está en la norma.',
      codigo: '#ifndef ESTRATOS_SUELO_H\n#define ESTRATOS_SUELO_H\n/* … */\n#endif',
    },
    cpp: {
      como: 'Igual que en C. Un [[modulo|módulo]] no la necesita, porque importarlo dos veces no añade nada.',
    },
    java: { noExiste: 'No se incluye texto, así que no hay nada que entre dos veces.' },
    python: {
      noExiste: 'El intérprete apunta en `sys.modules` lo que ya ha importado y no lo ejecuta de nuevo.',
    },
    rust: { noExiste: 'Cada archivo se nombra una vez con `mod`, y los demás se refieren a él por su ruta.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'cabecera',
      vinculo: 'parte-de',
      explicacion: 'Va dentro, en la primera y la última línea.',
    },
    {
      termino: 'macro',
      vinculo: 'se-implementa-con',
      explicacion: 'Su única señal es que cierta macro exista. No importa qué valga.',
    },
  ],
  citas: [
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'SF.8' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.10.2 y §6.10.8, párr. 1' },
  ],
});
