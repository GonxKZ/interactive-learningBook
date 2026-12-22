import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeStruct } from './escenarios.ts';
import { motorDeStruct } from './motor.ts';
import type { AccionDeStruct, ConfiguracionDeStruct, EstadoDeStruct, SucesoDeStruct } from './motor.ts';
import { CITA_ABI, CITA_C23, CITA_CACHE, CITA_CPP23, CITA_ITANIUM } from './piezas.ts';

const ficha: FichaDeMesa = {
  id: 'lab04/struct',
  titulo: 'Una struct por dentro',
  resumen:
    'Dónde cae cada miembro de una struct, qué bytes se quedan vacíos y cuántas caben en una línea de caché.',
  representa: [
    'El tamaño, la alineación y la posición de cada miembro en x86-64, con las reglas del ABI de System V en C y las del ABI de Itanium en C++. Coinciden con GCC 15.2 y con Clang 21.1.8 en 10 000 declaraciones al azar.',
    'Structs dentro de structs, arrays, uniones, campos de bits, `alignas`, `packed`, el miembro de array flexible, las clases base y `[[no_unique_address]]`.',
    'Qué orden de los miembros ocupa menos, probándolos, y cuántos elementos de un array quedan partidos entre dos líneas de caché.',
  ],
  omite: [
    'Las funciones virtuales y la herencia virtual de C++. Una clase con una función virtual lleva dentro un puntero de 8 bytes que no se ve en la declaración.',
    'Cuatro rincones de `[[no_unique_address]]` en los que GCC y Clang no siempre se ponen de acuerdo. Si una declaración cae en uno, la mesa la rechaza y dice en cuál.',
    'Lo que tarda cada acceso. La mesa cuenta los datos partidos entre dos líneas de caché, y lo que cuesta leer uno depende del procesador.',
  ],
  fuentes: [CITA_ABI, CITA_ITANIUM, CITA_C23, CITA_CPP23, CITA_CACHE],
};

export const mesaDeStruct: Mesa<ConfiguracionDeStruct, EstadoDeStruct, AccionDeStruct, SucesoDeStruct> = {
  ficha,
  motor: motorDeStruct,
  escenarios: escenariosDeStruct,
};

export default registrar(mesaDeStruct);
