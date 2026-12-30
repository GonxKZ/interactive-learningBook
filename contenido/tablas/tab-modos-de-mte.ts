import type { TablaExplicada } from '#dominio/explicaciones/tabla.ts';

const ANDROID = '04-guia_curso-2024-arm-mte-guide';
const ARM = '04-especificacion-2019-arm-mte-wp';
const PASA = 'Qué pasa cuando las etiquetas no coinciden';
const PARA = 'Para qué se recomienda';

const tabla: TablaExplicada = {
  id: 'tab-modos-de-mte',
  filas: [
    {
      id: 'sincrono',
      rotulo: 'Síncrono',
      causa: 'El procesador no da por hecho el acceso hasta haber comparado las etiquetas.',
      relaciones: [
        {
          con: 'asincrono',
          explicacion: 'Si en el otro aparece un aviso, se repite el caso en este para saber dónde fue.',
        },
      ],
      citas: [{ recurso: ANDROID, lugar: '«Synchronous mode (SYNC)»' }],
      celdas: [
        {
          columna: PASA,
          causa:
            'La excepción ocurre en la instrucción equivocada, así que se sabe cuál es y a qué dirección iba.',
          casos: [
            {
              cuando: 'Un programa de Android lee con un puntero viejo',
              pasa: 'Recibe `SIGSEGV` con el código `SEGV_MTESERR` y la dirección.',
              visto: null,
            },
          ],
          citas: [
            { recurso: ANDROID, lugar: '«Synchronous mode (SYNC)»' },
            { recurso: ARM, lugar: 'pág. 4' },
          ],
        },
        {
          columna: PARA,
          causa:
            'Al probar importa más saber dónde está el error que ir deprisa. También se pone en procesos que reciben datos de cualquiera, para que no lleguen a escribir ni una vez.',
        },
      ],
    },
    {
      id: 'asincrono',
      rotulo: 'Asíncrono',
      causa: 'El procesador compara sin hacer esperar al programa y apunta que ha habido un fallo.',
      relaciones: [
        {
          con: 'sincrono',
          explicacion: 'Se usa después del otro, cuando en las pruebas ya no salen avisos.',
        },
      ],
      citas: [{ recurso: ANDROID, lugar: '«Asynchronous mode (ASYNC)»' }],
      celdas: [
        {
          columna: PASA,
          causa: 'El fallo queda apuntado en un registro del procesador, que no dice qué instrucción fue.',
          despues: [
            'El programa sigue con lo que tenga entre manos.',
            'Hace una llamada al sistema, o lo interrumpe el reloj, y se entra en el núcleo.',
            'El núcleo mira la nota y termina el proceso.',
          ],
          casos: [
            {
              cuando: 'Un programa de Android escribe con un puntero viejo',
              pasa: 'La escritura se queda hecha. Al rato recibe `SIGSEGV` con el código `SEGV_MTEAERR`, sin dirección.',
              visto: null,
            },
          ],
          citas: [
            { recurso: ANDROID, lugar: '«Asynchronous mode (ASYNC)»' },
            { recurso: ARM, lugar: 'pág. 4' },
          ],
        },
        {
          columna: PARA,
          causa: 'Frena menos. Lo proponen para programas en los que ya se sabe que quedan pocos errores.',
        },
      ],
    },
    {
      id: 'asimetrico',
      rotulo: 'Asimétrico',
      causa: 'Llegó más tarde, con Armv8.7, y mezcla los otros dos.',
      relaciones: [
        {
          con: 'asincrono',
          explicacion: 'Al sistema se le puede decir que ponga este cuando un programa pida aquel.',
        },
      ],
      citas: [{ recurso: ANDROID, lugar: '«Asymmetric mode (ASYMM)»' }],
      celdas: [
        {
          columna: PASA,
          causa:
            'Una lectura necesita esperar al dato de todas formas. Una escritura se puede dejar en marcha y seguir.',
          casos: [
            {
              cuando: 'Se usa un puntero viejo para leer y después para escribir',
              pasa: 'El programa muere en la lectura. Si fuera al revés, la escritura se haría.',
              visto: null,
            },
          ],
          citas: [{ recurso: ANDROID, lugar: '«Asymmetric mode (ASYMM)»' }],
        },
        {
          columna: PARA,
          causa: 'Cuesta más o menos lo mismo que el asíncrono y caza las lecturas en el sitio.',
        },
      ],
    },
  ],
};

export default tabla;
