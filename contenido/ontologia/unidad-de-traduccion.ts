import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'unidad-de-traduccion',
  nombre: 'unidad de traducción',
  ingles: 'translation unit',
  variantes: ['unidades de traducción', 'unidad', 'TU', 'unidad de compilación'],
  necesidad:
    'Un programa grande se cambia por trozos y se vuelve a compilar por trozos. Hay que saber qué tiene delante el compilador en cada uno, porque de lo demás no puede decir nada.',
  definicion:
    'Un archivo fuente con todo lo que mete en él `#include`, después de que el [[preprocesador]] haya terminado. Es lo que el [[compilador]] traduce de una vez, y de cada una sale un archivo objeto.',
  frontera:
    'No es lo mismo que un archivo. Una [[cabecera]] sola no suele serlo, y su texto está en todas las unidades que la incluyen. El compilador no guarda nada de una para la siguiente, ni aunque las dos vayan en la misma orden.',
  falsosAmigos: [
    {
      palabra: 'módulo',
      idioma: 'es',
      aclaracion:
        'En C se llama a veces módulo a un `.c` con su cabecera. Los [[modulo|módulos]] de C++20 son otra cosa, y uno solo puede estar repartido entre varias unidades de traducción.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Cada `.c` con sus cabeceras. Con `gcc -E` se ve el texto entero.',
    },
    cpp: {
      como: 'Como en C. Los archivos de un módulo también son unidades de traducción, y se pueden compilar cada uno por su lado cuando existe la interfaz de la que dependen.',
    },
    java: {
      como: 'La *compilation unit* es un archivo `.java`. El compilador abre además las clases que ese archivo nombra, aunque estén en otros.',
    },
    python: {
      noExiste:
        'Cada archivo se convierte en bytecode cuando se importa, y lo que nombra de otros se busca mientras el programa corre.',
    },
    rust: {
      como: 'Se compila de una vez el *crate* entero, con todos sus archivos. Dentro de él las funciones se ven unas a otras estén donde estén.',
    },
    cuda: {
      como: 'Un archivo `.cu` con lo que incluye. `nvcc` lo recorre varias veces, una para la CPU y otra por cada tipo de GPU.',
    },
  },
  vecinos: [
    {
      termino: 'preprocesador',
      vinculo: 'presupone',
      explicacion: 'Es quien la arma, pegando las cabeceras en el archivo.',
    },
    {
      termino: 'enlace',
      vinculo: 'presupone',
      explicacion: 'Los nombres con enlace externo son el único hilo entre dos unidades de C.',
    },
    {
      termino: 'compilador',
      vinculo: 'alternativa-a',
      explicacion:
        'Podría leer el programa entero de una vez, y con `-flto` hace casi eso al enlazar. Leerlo por unidades permite repetir solo la que ha cambiado.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§5.1.1.1, párr. 1' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§5.1' },
  ],
});
