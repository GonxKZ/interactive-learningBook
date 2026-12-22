import type { RegionDeMpu } from '#dominio/cortex-m/mpu.ts';
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { estropeadas } from './memoria.ts';
import { motor } from './motor.ts';

/** La región más baja que cabe después de `quietas`, que acaba en 0x20000804. */
const DETRAS_DE_LAS_VARIABLES: RegionDeMpu = {
  numero: 0,
  base: 0x20000820,
  tamano: 32,
  permiso: 'nada',
  ejecutable: false,
};

const DEL_CAPITULO: Configuracion = {
  caja: 0x20000000,
  quietas: 0x20000800,
  pila: 0x20002000,
  guardia: null,
};

const perdidas = ({ estado }: Final<Estado>): number => estropeadas(estado).length;
const cuantas = (numero: number): string => (numero === 1 ? '1 partícula' : `${numero} partículas`);

export const mesaDeLaMpu: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-regiones-de-la-mpu',
    titulo: 'Una pila que llega a las variables',
    resumen:
      'Los 8 KiB de SRAM de un chip, con la caja, la pantalla y la pila del ejemplo. Puedes moverlas y poner una región sin permisos.',
    representa: [
      'Cada byte que escriben `main` y `dibujar`, en el orden en que lo escriben. El resultado es el del programa ejecutado en un emulador, también al mover las cosas de sitio.',
      'Las reglas de tamaño y alineación de una región de la MPU, y que el fallo salta antes de escribir.',
      'Que por debajo de 0x20000000 no hay memoria en este chip.',
    ],
    omite: [
      'Las instrucciones que encienden la MPU al arrancar, que son unas cuantas escrituras en sus registros.',
      'Las otras siete regiones, los permisos distintos con y sin privilegios y las subregiones.',
      'Lo que pasa después del fallo. El procesador guardaría más registros en la misma pila y ejecutaría la función preparada para ese fallo.',
      'El ruido que hay en la SRAM al encender. El modelo dice que lo hay y no se inventa cuál.',
    ],
    fuentes: [
      { recurso: 'st-2020-pm0214-stm32-cortex-m4', lugar: '§4.2, pp. 193-200' },
      { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§4.5, p. 4-37' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'la-pantalla',
      titulo: 'La pantalla que se come una partícula',
      invitacion:
        'El mismo programa, sin MPU y con una región sin permisos de 32 bytes en 0x20000820. Sigue los dos hasta que uno se pare.',
      configuracion: DEL_CAPITULO,
      comparar: {
        rotulos: ['Sin MPU', 'Con una región sin permisos'],
        configuracion: { ...DEL_CAPITULO, guardia: DETRAS_DE_LAS_VARIABLES },
      },
      horizonte: 14,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántas partículas se pierden con la región puesta?',
        opciones: ['Ninguna, porque el fallo salta antes', '1', '32', '256'],
        correcta: ([, conRegion]) => ['0', '1', '32', '256'].indexOf(String(perdidas(conRegion))),
        explicacion: ([sinRegion, conRegion]) =>
          `Se pierde ${cuantas(perdidas(conRegion))}, igual que sin ella (${perdidas(sinRegion)}). La pantalla se borra de la dirección más baja a la más alta, y lo más bajo es la última partícula. Cuando \`dibujar\` llega a la región ya ha escrito 40 bytes. A cambio, el fallo señala la instrucción culpable, y sin la región el programa sigue como si nada.`,
      },
      fotogramas: [0, 2, 3, 5, 6, 10],
    },
    {
      id: 'libre',
      titulo: 'Que salte antes',
      invitacion:
        'La región sigue en 0x20000820. Cambia de sitio la caja, `quietas` o el principio de la pila hasta que el fallo salte sin haber perdido ninguna partícula.',
      configuracion: { ...DEL_CAPITULO, guardia: DETRAS_DE_LAS_VARIABLES },
      horizonte: 14,
      fotogramas: [0, 3, 5],
    },
  ],
};

export default registrar(mesaDeLaMpu);
