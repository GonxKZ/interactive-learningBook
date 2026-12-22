import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenas.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDeQueNumeroMirar: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-que-numero-mirar',
    titulo: 'Qué número mirar',
    resumen:
      'Copias de un programa que comparten una tabla, dentro de un grupo de control. Cuatro preguntas sobre su memoria y la cifra que contesta cada una.',
    representa: [
      'La memoria residente cuenta entero lo que ve cada proceso, la proporcional lo divide entre quienes lo ven y la única cuenta solo lo que no ve nadie más.',
      'Una copia nueva nace compartiendo la tabla, y el primero que escribe en un trozo compartido se lleva una copia de él.',
      'El grupo de control suma los programas y los archivos que han leído. Al llegar al máximo se olvidan primero los archivos.',
      'La memoria disponible cuenta los archivos leídos como recuperables, y la libre no.',
    ],
    omite: [
      'La tabla va en trozos de 10 MiB para que se vean. En realidad se comparte y se copia página a página, de 4 KiB en x86-64.',
      'Faltan el código del programa y sus bibliotecas, que también se comparten, las tablas de páginas y lo que el sistema operativo gasta en cada proceso. Todo eso también se apunta al grupo.',
      'Aquí se puede olvidar cualquier archivo. Linux guarda algo de caché porque sin ella el sistema va a tirones, y por eso su memoria disponible es una estimación.',
      'Toda la memoria de los programas es anónima. Con archivos proyectados, cerrar un programa recupera menos de lo que dice su memoria única, y con memoria compartida hay parte de la cuenta de archivos que no se puede olvidar.',
      'No hay espacio de intercambio. Con él, parte de la memoria de los programas podría salir al disco antes de matar a nadie.',
      'El asesino de procesos de Linux puntúa a cada uno por la memoria que tiene y admite preferencias. Aquí todas las copias empatan y cae la más reciente.',
    ],
    fuentes: [
      {
        recurso: '03-especificacion-2025-linux-proc',
        lugar: 'tablas de smaps, «meminfo» y «Adjust the oom-killer score»',
      },
      { recurso: '03-especificacion-2025-man-man5_proc_pid_smaps', lugar: 'DESCRIPTION' },
      { recurso: '03-guia_curso-2018-gregg-wss', lugar: 'introducción' },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeQueNumeroMirar);
