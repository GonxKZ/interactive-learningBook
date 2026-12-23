import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { LINEAS } from './paisaje.ts';

const ABRASH = '15_lib_1997_abrash_graphics_programming_black_book_complete';

const hastaAcabar = (imagenes: number, vuelta: number): number => (imagenes - 1) * (LINEAS + vuelta) + LINEAS;

const EN_LA_SEGUNDA = [
  'La de antes, igual, hasta que el cambio esté entero',
  'Unas cosas ya teñidas y otras con su color de siempre',
  'Puntos de nieve por toda la pantalla',
  'Todo teñido de rojo',
] as const;

export const mesaDeLaPaleta: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-paleta-y-ciclo-de-color',
    titulo: 'El color está en la tabla',
    resumen:
      'Una imagen que solo guarda números y una tabla que dice de qué color es cada uno. El programa cambia la tabla y la imagen se mueve sin que nadie la toque.',
    representa: [
      'La tarjeta mira la tabla otra vez con cada píxel de cada imagen.',
      'Escribir en la tabla mientras se manda una línea deja en ella puntos sueltos.',
      'Cada tanda cuesta un `OUT` para decir por qué casilla se empieza y tres por color.',
    ],
    omite: [
      'La imagen tiene 80 píxeles y 16 colores. En el modo 13h son 64 000 y 256.',
      'Qué píxel se estropea depende del instante exacto. Aquí es siempre uno por casilla escrita, en un sitio elegido por el modelo.',
      'Un color del VGA son seis bits de rojo, seis de verde y seis de azul. Aquí cada casilla tiene un tono con nombre.',
    ],
    fuentes: [
      { recurso: ABRASH, lugar: 'cap. 33, «If You Can’t Call the BIOS, Who Ya Gonna Call?»' },
      { recurso: ABRASH, lugar: 'cap. 34, «The Heart of the Problem»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'el-rio',
      titulo: 'El río corre solo',
      invitacion:
        'Sigue una franja clara del río de una imagen a la siguiente. Después toca un píxel del agua y mira qué número guarda en cada una.',
      configuracion: { cambio: 'rio', cuando: 'en-la-vuelta', porTurno: 4, vuelta: 2 },
      horizonte: hastaAcabar(4, 2),
      fotogramas: [8, 10, 18, 28],
    },
    {
      id: 'a-deshora',
      titulo: 'Escribir mientras se manda la imagen',
      invitacion:
        'Los dos corren los mismos ocho tonos. El de la izquierda espera a que el monitor vuelva arriba y el otro empieza con la primera línea.',
      configuracion: { cambio: 'rio', cuando: 'en-la-vuelta', porTurno: 4, vuelta: 2 },
      comparar: {
        rotulos: ['En la vuelta', 'En cuanto puede'],
        configuracion: { cambio: 'rio', cuando: 'en-cuanto-puede', porTurno: 4, vuelta: 2 },
      },
      horizonte: hastaAcabar(3, 2),
      fotogramas: [1, 2, 8, 18],
    },
    {
      id: 'no-cabe',
      titulo: 'Dieciséis casillas y sitio para doce',
      invitacion:
        'Ahora se tiñe de rojo la tabla entera, como cuando te dan en DOOM. El programa espera a la vuelta, y en ella le caben doce casillas.',
      configuracion: { cambio: 'tinte', cuando: 'en-la-vuelta', porTurno: 6, vuelta: 2 },
      horizonte: hastaAcabar(2, 2),
      prediccion: {
        segun: 'esta-historia',
        hastaElHorizonte: true,
        pregunta: '¿Qué se ve en la segunda imagen?',
        opciones: EN_LA_SEGUNDA,
        correcta: ([{ estado }]) =>
          estado.nevadas > 0 ? 2 : estado.mezcladas > 0 ? 1 : estado.cual > 0 && estado.toca === null ? 3 : 0,
        explicacion: ([{ estado }]) =>
          `La tarjeta usa la tabla como esté. Al empezar la segunda imagen había ${estado.toca ?? 0} casillas con el color nuevo, y a las demás no les había dado tiempo. La mezcla dura una imagen entera, hasta la vuelta siguiente.`,
      },
      fotogramas: [8, 10, 14, 18],
    },
    {
      id: 'libre',
      titulo: 'A tu manera',
      invitacion:
        'Elige qué se cambia, cuándo se escribe y cuánto da tiempo a escribir. Busca lo menos que hace falta para que ninguna imagen salga mal.',
      configuracion: { cambio: 'tinte', cuando: 'en-cuanto-puede', porTurno: 4, vuelta: 2 },
      horizonte: hastaAcabar(5, 2),
      fotogramas: [8, 18, 48],
    },
  ],
};

export default registrar(mesaDeLaPaleta);
