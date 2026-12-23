import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeMapa } from './escenarios.ts';
import { motorDeMapa } from './motor.ts';
import type { AccionDeMapa, ConfiguracionDeMapa, EstadoDeMapa, SucesoDeMapa } from './motor.ts';
import {
  CITA_EXEC,
  CITA_MAPAS,
  CITA_MARCO,
  CITA_RELRO,
  CITA_SECCIONES,
  CITA_SEGMENTOS,
  CITA_TLS,
} from './piezas.ts';

const ficha: FichaDeMesa = {
  id: 'lab04/mapa',
  titulo: 'Del código al proceso',
  resumen:
    'A un lado, un archivo de C. Al otro, el ejecutable y el proceso. Cada declaración cae en un sitio, y se puede cambiar para verla caer en otro.',
  representa: [
    'La sección a la que va cada objeto con GCC 15 y con Clang 21 en Linux x86-64, según dónde esté escrito, si es `static`, `const` o de cada hilo, y con qué valor empieza.',
    'El marco de cada función compilada sin optimizar: a qué distancia de `%rbp` queda cada parámetro y cada local, y cuánto separa un marco del siguiente.',
    'Los segmentos que proyecta el cargador, sus permisos y el orden de las zonas del proceso.',
    'Lo que ocupan en el archivo y en la memoria los datos del programa.',
  ],
  omite: [
    'Lo que añaden la biblioteca de C y el enlazador, que es casi todo lo que hay en un ejecutable pequeño. Los tamaños de aquí son solo los de lo que se declara.',
    'Lo que hace el optimizador. Con `-O2`, muchas locales no llegan a tener sitio en la memoria: viven en un registro o desaparecen.',
    'El número de guarda que muchas distribuciones ponen debajo de la dirección de retorno para notar un desbordamiento. Aquí se compila con `-fno-stack-protector`, y sin eso el marco de una función con arrays sale distinto.',
    'Las direcciones. El sistema las cambia en cada ejecución; lo que se mantiene es el orden de las zonas y la distancia dentro de cada una.',
    'Los ejecutables que se cargan siempre en la misma dirección (`-no-pie`). En ellos la dirección de un texto se sabe al enlazar, y un puntero constante que la guarda va a `.rodata`.',
    'El tope de la pila, que en Linux suele ser de 8 MiB. Aquí cabe un array local más grande; en un programa de verdad, usarlo lo mata.',
    'Las bibliotecas compartidas, que se proyectan entre el montón y la pila con sus propios segmentos.',
  ],
  fuentes: [CITA_SECCIONES, CITA_SEGMENTOS, CITA_EXEC, CITA_MARCO, CITA_TLS, CITA_RELRO, CITA_MAPAS],
};

export const mesaDeMapa: Mesa<ConfiguracionDeMapa, EstadoDeMapa, AccionDeMapa, SucesoDeMapa> = {
  ficha,
  motor: motorDeMapa,
  escenarios: escenariosDeMapa,
};

export default registrar(mesaDeMapa);
