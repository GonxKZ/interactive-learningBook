import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'informacion-de-depuracion',
  nombre: 'información de depuración',
  ingles: 'debugging information',
  variantes: ['debug info', 'símbolos de depuración'],
  necesidad:
    'Cuando un programa se para en la dirección `4a`, quien lo ha escrito quiere saber en qué línea está y cuánto vale `p->vy`. En las instrucciones no queda nada de eso.',
  definicion:
    'Descripción del código fuente que el compilador guarda junto al [[codigo-maquina|código máquina]] si se le pide con `-g`. Dice de qué línea sale cada dirección, qué campos tiene cada tipo y dónde está cada variable.',
  frontera:
    'No forma parte del programa. Va en secciones que no se cargan, se puede guardar en otro archivo y se puede quitar. Que un programa optimizado se depure mal se debe a la optimización, que junta y mueve instrucciones.',
  falsosAmigos: [
    {
      palabra: 'versión de depuración',
      idioma: 'es',
      aclaracion:
        'Suele llamarse así a compilar con `-g`, sin optimizar y con comprobaciones de más. Son tres cosas que se piden por separado.',
    },
  ],
  lenguajes: {
    c: { como: 'Con `-g`. En Linux va en formato DWARF, en secciones que empiezan por `.debug_`.' },
    cpp: { como: 'Igual que en C. Las plantillas hacen que ocupe mucho más.' },
    java: {
      como: 'El `.class` lleva una tabla de líneas, y por eso las trazas de una excepción dicen la línea. Con `-g` añade los nombres de las variables locales.',
    },
    python: { como: 'Siempre. Cada objeto de código sabe de qué línea sale cada instrucción.' },
    rust: { como: 'También DWARF en Linux. `cargo build` la incluye, y con `--release` no.' },
    cuda: {
      como: '`-g` es para la parte de la CPU, y `-G` para la de la GPU, que además apaga casi todas sus optimizaciones.',
    },
  },
  vecinos: [
    {
      termino: 'archivo-objeto',
      vinculo: 'parte-de',
      explicacion: 'Se guarda en secciones aparte del código.',
    },
    {
      termino: 'simbolo',
      vinculo: 'se-distingue-de',
      explicacion:
        'Los símbolos bastan para saber en qué función está una dirección. La línea, los tipos y las variables solo están aquí.',
    },
  ],
  citas: [
    { recurso: '06-2017-dwarf-debugging-information-format-v5', lugar: '§1.1 y §6.2' },
    { recurso: '06-2026-gcc-using-gnu-compiler-collection', lugar: '§3.11' },
  ],
});
