/** Lo que se dice de cada paso, antes y después de darlo. */
import { INSTRUCCIONES_POR_TURNO, instruccionDe } from './maquina.ts';
import type { Estado, Hecho, Intento, Programa, Tarea } from './maquina.ts';

export const NOMBRES: Readonly<Record<Programa, string>> = { a: 'A', b: 'B' };

const INTENTOS: Readonly<Record<Intento, string>> = {
  bucle: '`jmp`',
  cli: '`cli`',
  leer: 'saltar a `leer_sin_mirar`, una rutina del núcleo,',
  apagar: 'saltar a `apagar_interrupciones`, una rutina del núcleo,',
};

const RUTINAS: Readonly<Record<Intento, string>> = {
  bucle: 'una rutina',
  cli: 'una rutina',
  leer: '`leer_sin_mirar`',
  apagar: '`apagar_interrupciones`',
};

const TAREAS: Readonly<Record<Tarea, string>> = {
  'apuntar-puertas': 'El núcleo apunta por dónde se entra en él',
  'poner-reloj': 'El núcleo pone en marcha el reloj',
  guardar: 'El núcleo guarda los registros del programa',
  cerrar: 'El núcleo decide qué hace con A',
  elegir: 'El núcleo elige quién sigue',
  soltar: 'El núcleo suelta el procesador',
  rutina: 'La rutina del núcleo hace su trabajo',
  'salir-de-la-rutina': 'La rutina del núcleo termina',
};

/** Qué va a pasar en el siguiente paso, en pocas palabras. */
export function describirPaso(estado: Estado): string {
  const { quien, tarea, faltan, sinAtender, teclaPendiente, interrupciones } = estado;
  if (teclaPendiente && interrupciones) return 'Entra la tecla que estaba esperando';
  if (quien === 'nucleo') return TAREAS[tarea ?? 'elegir'];
  if (faltan === 0 && !sinAtender) return 'Salta el reloj';
  return `${NOMBRES[quien]} ejecuta \`${instruccionDe(estado, quien)}\``;
}

/** Se entra siempre en el nivel 0, y solo se sube si no se estaba ya en él. */
const subirDesde = (nivel: 0 | 3): string => (nivel === 0 ? '' : ', sube al nivel 0');

export function contarHecho(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'apunta-las-puertas':
      if (!hecho.fijas)
        return 'El núcleo apunta por dónde entran el reloj y los errores, y deja que cada programa elija por dónde entra él.';
      return hecho.modos
        ? 'El núcleo apunta por qué direcciones se puede entrar en él. A partir de ahora no vale ninguna otra.'
        : 'El núcleo apunta por qué direcciones se entra en él. Con un solo nivel, nada obliga a un programa a respetarlas.';
    case 'pone-el-reloj':
      return hecho.hay
        ? `El núcleo pone en marcha el reloj, que lo despertará cada ${INSTRUCCIONES_POR_TURNO} instrucciones de un programa.`
        : 'No hay reloj que poner. El núcleo tendrá que confiar en que los programas vuelvan.';
    case 'elige':
      return hecho.porque === 'politica'
        ? `El núcleo elige el programa ${NOMBRES[hecho.programa]}, que es al que le toca.`
        : 'El núcleo elige el programa B, porque A está cerrado.';
    case 'suelta':
      if (hecho.enLaRutina)
        return `El núcleo carga los registros de ${NOMBRES[hecho.programa]}, que sigue donde estaba, a mitad de la rutina y en el nivel 0.`;
      return hecho.nivel === 3
        ? `El núcleo carga los registros de ${NOMBRES[hecho.programa]}, baja al nivel 3 y suelta el procesador.`
        : `El núcleo carga los registros de ${NOMBRES[hecho.programa]} y suelta el procesador. No hay otro nivel al que bajar.`;
    case 'instruccion':
      return `${NOMBRES[hecho.programa]} ejecuta \`${hecho.texto}\`.`;
    case 'apaga-las-interrupciones':
      return 'A ejecuta `cli` y el procesador obedece, porque todo corre en el nivel 0. Las interrupciones quedan apagadas.';
    case 'se-niega':
      return `A intenta ${INTENTOS[hecho.intento]} y el procesador se niega, porque está en el nivel 3. Entra en el núcleo por la puerta de los errores.`;
    case 'se-cuela':
      return `A salta a ${RUTINAS[hecho.intento]}, una rutina del núcleo, y nadie mira por dónde entra. ${hecho.desde === 0 ? 'No hay otro nivel al que subir' : 'El procesador sube al nivel 0'}.`;
    case 'lee-sin-mirar':
      return 'La rutina del núcleo lee el disco. Las comprobaciones estaban unas líneas más arriba, y A se las ha saltado.';
    case 'apaga-desde-dentro':
      return 'La rutina del núcleo apaga las interrupciones, sin preguntar quién la ha llamado.';
    case 'sale-de-la-rutina':
      return 'La rutina termina y A sigue en su programa.';
    case 'salta-el-reloj':
      return `Salta el reloj. El procesador deja el programa ${NOMBRES[hecho.programa]} donde está${subirDesde(hecho.desde)} y entra en el núcleo por la puerta del reloj.`;
    case 'nadie-oye-el-reloj':
      return 'Salta el reloj y nadie lo oye, porque las interrupciones están apagadas. A sigue.';
    case 'guarda':
      return `El núcleo guarda los registros de ${NOMBRES[hecho.programa]} para que pueda seguir después por el mismo sitio.`;
    case 'cierra':
      return 'El núcleo cierra A. Podría haber hecho otra cosa, porque esto ya no lo decide el procesador.';
    case 'llega-la-tecla':
      return [
        hecho.esperaba ? 'Entra la tecla que estaba esperando.' : 'Alguien pulsa una tecla.',
        `El procesador deja ${hecho.enLaRutina ? 'la rutina a medias' : `el programa ${NOMBRES[hecho.programa]}`}${subirDesde(hecho.desde)} y entra en el núcleo por la puerta del teclado.`,
        ...(hecho.enLaRutina ? ['Se ha entrado en el núcleo desde el propio núcleo.'] : []),
      ].join(' ');
    case 'nadie-oye-la-tecla':
      return hecho.manda === 'nucleo'
        ? 'Alguien pulsa una tecla mientras trabaja el núcleo, que tiene las interrupciones apagadas. El aviso se queda esperando.'
        : `Alguien pulsa una tecla y nadie la oye, porque ${NOMBRES[hecho.manda]} corre con las interrupciones apagadas. El aviso se queda esperando.`;
  }
}
