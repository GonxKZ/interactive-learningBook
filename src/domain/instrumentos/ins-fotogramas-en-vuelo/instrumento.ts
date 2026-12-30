import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDelVuelo: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-fotogramas-en-vuelo',
    titulo: 'La CPU por delante de la GPU',
    resumen: 'La CPU prepara y la GPU dibuja, con los fotogramas de adelanto que se permitan.',
    representa: [
      'Cuándo empieza y acaba cada una con cada fotograma, con la misma cuenta que el ejemplo del capítulo.',
      'La valla que frena a la CPU cuando ya hay tantos en vuelo como se permite.',
      'Lo que se gana en ritmo y lo que se paga en retraso.',
    ],
    omite: [
      'La espera a que la pantalla refresque.',
      'Que la CPU y la GPU no tardan siempre lo mismo. Aquí solo puede atascarse la CPU, y una vez.',
      'Que la CPU reparte la preparación entre varios hilos.',
    ],
    fuentes: [{ recurso: '15_lib_2024_overvoorde_vulkan_tutorial_complete_book', lugar: 'p. 104' }],
  },
  motor,
  escenarios: [
    {
      id: 'dos-en-vuelo',
      titulo: 'Preparar, esperar y dibujar',
      invitacion:
        'Cada fotograma ocupa un hueco mientras se prepara, espera y se dibuja. Permite uno más y mira qué parte crece. Luego cambia lo que tarda cada una.',
      configuracion: { cpu: 6, gpu: 10, enVuelo: 2, tropieza: false },
      horizonte: 40,
      fotogramas: [0, 2, 4, 8, 16],
    },
  ],
};

export default registrar(mesaDelVuelo);
