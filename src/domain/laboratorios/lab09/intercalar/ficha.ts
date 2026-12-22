/** Qué reproduce la mesa `intercalar`, qué deja fuera y de dónde sale. */
import type { FichaDeMesa } from '../../nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'lab09/intercalar',
  titulo: 'Qué puede leer cada hilo',
  resumen:
    'Unos hilos con pocas líneas de C++. Tú eliges quién avanza y qué valor lee, y la mesa calcula todos los finales que el lenguaje permite.',
  representa: [
    'Variables normales y atómicas, los cinco órdenes de memoria, vallas, operaciones que leen y escriben de una vez, secuencias de liberación y `mutex`, con las reglas de C++20 a C++26.',
    'Las operaciones `seq_cst` siguen RC11, el modelo que corrigió C++11 y del que salió el texto de C++20. La fila que la norma pide para ellas prohíbe algún final más, y se puede elegir aparte. En lo demás, esa regla es como RC11.',
    'Las carreras de datos: en cuanto hay una, el programa deja de significar algo y la mesa no enseña ningún valor.',
    'Los finales que dan x86-64 (x86-TSO) y ARMv8 cuando el compilador traduce cada línea con la instrucción que emite Clang 21.',
  ],
  omite: [
    'Una lectura nunca devuelve algo que todavía no se ha escrito en la historia. ARMv8 sí deja que una lectura espere mientras se hace una escritura posterior, y RC11 lo prohíbe para no admitir valores salidos de la nada. En la prueba LB con `relaxed`, a ARMv8 le falta aquí el final en que los dos hilos leen 1. La norma de C++ tampoco lo impide: solo recomienda que no salgan valores que dependan de sí mismos, y aquí los dos unos son constantes.',
    '`memory_order_consume`. La propia norma avisa de que nadie ha conseguido que rinda más que `acquire`, y recomienda usar `acquire`.',
    'El compilador. Aquí cada línea se traduce por su cuenta, y uno de verdad puede juntar, quitar o cambiar de sitio accesos si el resultado sigue siendo uno de los permitidos.',
    'Las vueltas de un bucle de espera que no salen, una por una. Se cuenta la lectura con la que el hilo sale y, si lo último que hay en la variable no lo deja salir, también el final en que se queda dando vueltas.',
    'El tiempo. Que un hilo avance antes en la mesa no hace que ocurra antes: solo cuentan las flechas.',
  ],
  matices: [
    {
      id: 'antes-en-el-programa',
      verbo: 'precede',
      directa: 'va antes en el programa que',
      inversa: 'va después en el programa que',
      ingles: 'sequenced before',
      queSignifica: 'Las dos líneas son del mismo hilo y están escritas en ese orden.',
    },
    {
      id: 'lee-de',
      verbo: 'alimenta',
      directa: 'da su valor a',
      inversa: 'lee de',
      ingles: 'reads from',
      queSignifica: 'La lectura devuelve justo lo que dejó esa escritura.',
    },
    {
      id: 'se-sincroniza-con',
      verbo: 'precede',
      directa: 'se sincroniza con',
      inversa: 'se entera de',
      ingles: 'synchronizes with',
      queSignifica:
        'Todo lo que un hilo había hecho hasta ahí ocurre antes que lo que el otro haga a partir de aquí.',
    },
    {
      id: 'antes-en-la-variable',
      verbo: 'precede',
      directa: 'se escribe antes que',
      inversa: 'se escribe después que',
      ingles: 'modification order',
      queSignifica: 'Las dos escriben en la misma variable y todos los hilos las ven en ese orden.',
    },
    {
      id: 'lee-antes-que',
      verbo: 'precede',
      directa: 'lee antes de lo que escribe',
      inversa: 'sustituye lo que ha leído',
      ingles: 'from-read',
      queSignifica: 'La lectura devuelve un valor que esa escritura sustituye.',
    },
    {
      id: 'en-carrera-con',
      verbo: 'compite',
      directa: 'está en carrera con',
      inversa: 'está en carrera con',
      ingles: 'data race',
      queSignifica: 'Tocan la misma variable normal, una de las dos escribe y nada las ordena.',
    },
  ],
  fuentes: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '[intro.races], pp. 85–88' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '[atomics.order], pp. 1807–1808' },
    { recurso: 'lahav-2017-repairing-sc', lugar: '§3 y §4' },
    { recurso: 'batty-2011-mathematizing', lugar: '§2' },
    { recurso: 'sewell-2010-x86tso', lugar: '§3' },
    { recurso: 'pulte-sewell-2018-armv8', lugar: '§7' },
    { recurso: 'cambridge-2016-cpp11-mappings', lugar: 'tablas de x86 y de AArch64' },
  ],
};
