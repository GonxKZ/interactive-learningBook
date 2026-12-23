import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeErrores } from './escenarios.ts';
import { motorDeErrores } from './motor.ts';
import type { AccionDeErrores, ConfiguracionDeErrores, EstadoDeErrores, SucesoDeErrores } from './motor.ts';
import {
  CITA_ASAN,
  CITA_CHERI,
  CITA_CUARENTENA,
  CITA_FREE,
  CITA_HANDLES,
  CITA_MSAN,
  CITA_REVOCAR,
} from './piezas.ts';

const ficha: FichaDeMesa = {
  id: 'lab04/errores',
  titulo: 'Un puntero hacia algo que ya no está',
  resumen:
    'Un programa usa mal su memoria. Se ve qué queda en esos bytes, a quién se entregan después y qué ve cada una de cuatro protecciones.',
  representa: [
    'Lo que pasa de verdad después de un error, byte a byte, con un asignador que guarda sus cuentas junto a los datos y no comprueba nada. El mismo asignador, escrito en C, da los mismos resultados.',
    'AddressSanitizer con el montón: las zonas rojas, los bytes de sombra, la cuarentena y las fugas que busca al acabar.',
    'MemorySanitizer: qué bytes tienen un valor y cuándo avisa.',
    'Una tabla de handles con generación, y capacidades con límites y etiqueta, con revocación o sin ella.',
  ],
  omite: [
    'Lo que hace un compilador cuando un programa tiene comportamiento indefinido. Aquí cada línea se ejecuta tal como está escrita; uno de verdad puede dar por hecho que el error no ocurre y quitar código.',
    'Las comprobaciones de los asignadores de verdad. El de glibc, por ejemplo, detecta algunas dobles liberaciones y para el programa.',
    'Un acceso sin alinear que se sale solo a medias. A AddressSanitizer se le escapan algunos, y esta mesa no deja escribirlos.',
    'Que LeakSanitizer también mira la pila y los registros. Una dirección vieja que se haya quedado ahí puede esconder una fuga. Y si la variable es de `main`, al acabar ya no existe, y su bloque cuenta como perdido.',
    'La pila y las variables globales, que AddressSanitizer también vigila. Tampoco se ve la memoria que el proceso ya ha pedido cuando empieza `main`, que ocupa el primer trozo de alguna región.',
    'El tamaño exacto con el que CHERI puede guardar unos límites: los de un bloque muy grande se redondean.',
  ],
  fuentes: [CITA_ASAN, CITA_CUARENTENA, CITA_MSAN, CITA_HANDLES, CITA_CHERI, CITA_REVOCAR, CITA_FREE],
};

export const mesaDeErrores: Mesa<ConfiguracionDeErrores, EstadoDeErrores, AccionDeErrores, SucesoDeErrores> =
  { ficha, motor: motorDeErrores, escenarios: escenariosDeErrores };

export default registrar(mesaDeErrores);
