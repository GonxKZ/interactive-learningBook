import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { DEL_CAPITULO, SIN_AT, TRAS_LAS_INSTRUCCIONES } from './guiones.ts';
import { bytesGrabados, motor } from './motor.ts';

const grabados = ({ estado: { enlace } }: Final<Estado>): number =>
  enlace === null || enlace.quejas.length > 0 ? 0 : bytesGrabados(enlace);

const sobran = ({ estado: { enlace } }: Final<Estado>): number =>
  (enlace?.quejas ?? []).reduce((suma, queja) => suma + (queja.clase === 'no-cabe' ? queja.sobran : 0), 0);
const CUANTOS = [40, 208, 248, 8440];

export const mesaDelGuion: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-guion-de-enlazado',
    titulo: 'Un guion de enlazado que se puede cambiar',
    resumen:
      'Cambia el guion y mira dónde coloca cada sección el enlazador, qué se graba en la flash y qué se encuentra `main` al encender el chip.',
    representa: [
      'Las regiones, las secciones, las dos direcciones de cada una y los nombres que crea el guion.',
      'Las quejas del enlazador cuando algo no cabe, se pisa o no está definido.',
      'El arranque del capítulo, que copia y borra lo que digan los nombres, y los pasos de la caja.',
    ],
    omite: [
      'Buena parte del lenguaje de los guiones. Entiende el del capítulo y lo que puedas querer cambiar en él, y dice en qué línea se pierde.',
      'Qué bytes concretos tienen las instrucciones. Se sabe cuántos son y dónde están.',
      'El valor del ruido. Donde nadie ha escrito pone «ruido», y lo que se calcule con él tampoco se sabe.',
      'Lo que hace un chip si se escribe en su flash sin más. El modelo lo cuenta como un fallo.',
      'Las secciones que ninguna línea recoge. `ld.lld` busca un sitio para ellas, y aquí se da un aviso.',
    ],
    fuentes: [
      { recurso: '06-2026-gnu-ld-linker-manual', lugar: '§3.1 a §3.7' },
      { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.1.3, p. 2-4' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'la-caja',
      titulo: 'Con `AT > FLASH` y sin él',
      invitacion:
        'A la izquierda está el guion del capítulo. A la derecha, el mismo sin `AT > FLASH` en la línea de `.data`. Sigue los dos hasta `main` y después cámbialos.',
      configuracion: { programa: 'caja', guion: DEL_CAPITULO },
      comparar: {
        rotulos: ['Con `AT > FLASH`', 'Sin él'],
        configuracion: { programa: 'caja', guion: SIN_AT },
      },
      horizonte: 14,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Qué hace el enlazador cuando falta `AT > FLASH`?',
        opciones: [
          'Se queja de que `.data` no cabe',
          'Se queja de que falta un nombre',
          'Enlaza, y se graban los mismos bytes',
          'Enlaza, y se graban menos',
        ],
        correcta: ([con, sin]) => {
          const queja = sin.estado.enlace?.quejas[0]?.clase;
          if (queja !== undefined) return queja === 'no-cabe' ? 0 : 1;
          return grabados(con) === grabados(sin) ? 2 : 3;
        },
        explicacion: ([con, sin]) =>
          `Enlaza sin una queja. De ${grabados(con)} bytes se pasa a ${grabados(sin)}, porque los 32 de la caja ya no viajan en la flash. Al encender, la caja es ruido.`,
      },
      fotogramas: [0, 2, 4, 6, 9],
    },
    {
      id: 'una-tabla-de-mas',
      titulo: 'La copia que ya no está donde se la busca',
      invitacion:
        'El programa tiene la tabla `paredes`. A la izquierda, el arranque busca la caja al final de las instrucciones. A la derecha, el guion le dice dónde está con `LOADADDR`.',
      configuracion: { programa: 'con-paredes', guion: TRAS_LAS_INSTRUCCIONES },
      comparar: {
        rotulos: ['Al final de `.text`', 'Con `LOADADDR`'],
        configuracion: { programa: 'con-paredes', guion: DEL_CAPITULO },
      },
      horizonte: 14,
      fotogramas: [0, 3, 5, 8, 10],
    },
    {
      id: 'no-cabe',
      titulo: 'Un recorrido demasiado largo',
      invitacion:
        '`main` guarda ahora la casilla de la primera partícula en cada uno de los 2100 pasos. Son 2100 enteros de cuatro bytes, que se suman a los 32 de la caja y a los 8 de `pasos` y `huella`.',
      configuracion: { programa: 'recorrido', guion: DEL_CAPITULO },
      horizonte: 14,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántos bytes dice el enlazador que sobran?',
        opciones: ['40', '208', '248', '8440'],
        correcta: ([final]) => CUANTOS.indexOf(sobran(final)),
        explicacion: ([final]) =>
          `Sobran ${sobran(final)}. Se necesitan 8440 bytes de SRAM y el guion dice que hay 8192.`,
      },
      fotogramas: [0, 2, 4, 5],
    },
  ],
};

export default registrar(mesaDelGuion);
