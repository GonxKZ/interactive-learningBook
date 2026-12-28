import { enTiempo } from '#dominio/instrumentos/comun-tiempos/tiempos.ts';
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escritor } from '#dominio/texto/numeros.ts';
import { motor, ratosDe, total } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { dura, VUELTAS } from './vueltas.ts';

const TODO: Configuracion = { manera: 'copiar', mib: 256, cambia: 'todo' };
const entero = escritor({ maximumFractionDigits: 0 });
const laUltima = (estado: Estado): number => dura(ratosDe(estado).at(-1) ?? []);

export const mesaDeNoCopiar: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-coste-de-no-copiar',
    titulo: 'Un bucle entre la CPU y la GPU',
    resumen:
      'La GPU calcula, la CPU cambia algo, y vuelta a empezar. Se ve en qué se va el tiempo copiando a mano, dejando que las páginas se muden solas o avisando antes.',
    representa: [
      'Lo que tarda cada vuelta y qué parte es calcular.',
      'Que la primera vez hay que llevarlo todo, se escriba la copia o no.',
      'Lo que cambia según la CPU toque una página o todas.',
    ],
    omite: [
      'Los tiempos son los medidos en el capítulo con 256 MiB, cada uno en su programa. Con otros tamaños se han estirado en proporción.',
      'Lo que tarda la CPU en hacer sus cambios. En cada página escribe un solo número.',
      'Que atender fallos es trabajo de la CPU, y si está ocupada se tarda más.',
      'Lo que costaría volver a avisar cuando solo ha cambiado una página, que no está medido. Aquí sube fallando también con «Avisando antes».',
    ],
    fuentes: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.1.1.2.1.2 y §4.1.4.1' }],
  },
  motor,
  escenarios: [
    {
      id: 'cambia-una',
      titulo: 'La CPU solo toca una',
      invitacion:
        'Son 256 MiB, y en cada vuelta la CPU cambia un número, como quien mira si el error ya es pequeño. En la primera historia hay una copia escrita en el programa. En la segunda no hay ninguna.',
      configuracion: { ...TODO, cambia: 'una' },
      comparar: {
        rotulos: ['Copiando', 'Sin copias'],
        configuracion: { manera: 'fallos', mib: 256, cambia: 'una' },
      },
      horizonte: VUELTAS + 1,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuánto más tarda la tercera vuelta sin copias?',
        opciones: ['Un milisegundo', 'Unos veinte', 'Más de cien'],
        correcta: ([copia, falla]) => {
          const deMas = laUltima(falla.estado) - laUltima(copia.estado);
          return deMas < 5 ? 0 : deMas < 60 ? 1 : 2;
        },
        explicacion: ([{ estado: copia }, { estado: falla }]) =>
          `Alrededor de uno, ${enTiempo(laUltima(falla))} contra ${enTiempo(laUltima(copia))}. Los datos se quedan donde están y solo se mueve una página. Lo que se paga es la primera vuelta, y en un bucle largo deja de notarse.`,
      },
      fotogramas: [1, 2, VUELTAS],
    },
    {
      id: 'cambia-todo',
      titulo: 'La CPU las toca todas',
      invitacion: 'El mismo bucle, y ahora la CPU escribe en cada vuelta un número en cada página.',
      configuracion: TODO,
      comparar: { rotulos: ['Copiando', 'Sin copias'], configuracion: { ...TODO, manera: 'fallos' } },
      horizonte: VUELTAS + 1,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuánto más tarda el que no copia?',
        opciones: ['Lo mismo, porque viajan los mismos datos', 'El doble', 'Más de diez veces más'],
        correcta: ([copia, falla]) => {
          const veces = total(falla.estado) / total(copia.estado);
          return veces < 1.5 ? 0 : veces < 10 ? 1 : 2;
        },
        explicacion: ([{ estado: copia }, { estado: falla }]) =>
          `Unas ${entero(total(falla) / total(copia))} veces más, ${enTiempo(total(falla))} contra ${enTiempo(total(copia))}. En cada vuelta las páginas vuelven a la CPU y después suben otra vez, y todas a base de fallos. Las cuentas son las mismas y tardan lo mismo en los dos.`,
      },
      fotogramas: [1, 2, VUELTAS],
    },
    {
      id: 'libre',
      titulo: 'Tu bucle',
      invitacion: 'Elige cómo llegan los datos, cuántos son y cuántas páginas toca la CPU en cada vuelta.',
      configuracion: { ...TODO, manera: 'prefetch' },
      horizonte: VUELTAS + 1,
      fotogramas: [1, 2, VUELTAS],
    },
  ],
};

export default registrar(mesaDeNoCopiar);
