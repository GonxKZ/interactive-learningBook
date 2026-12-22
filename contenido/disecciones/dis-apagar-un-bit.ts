import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';

/** Un trozo de la única línea: de la primera columna a la que va justo detrás de la última. */
const de = (columna: number, columnaFinal: number): Tramo => ({
  linea: 1,
  columna,
  lineaFinal: 1,
  columnaFinal,
});

const diseccion: Diseccion = {
  id: 'dis-apagar-un-bit',
  titulo: 'Apagar un bit y dejar quietos los demás',
  pregunta: '¿Qué hace cada símbolo de `p &= ~(1u << k);`?',
  gramatica: 'cpp',
  texto: 'p &= ~(1u << k);\n',
  seLee:
    'Construye un número que tiene todos los bits a 1 menos el del lugar ka. Haz con él y con pe un «y» bit a bit, y guarda el resultado en pe.',
  tramos: {
    orden: [de(1, 17)],
    'orden/p': [de(1, 2)],
    'orden/guardar': [de(3, 5)],
    'orden/mascara': [de(6, 16)],
    'orden/mascara/invertir': [de(6, 7)],
    'orden/mascara/parentesis': [de(7, 8), de(15, 16)],
    'orden/mascara/un-bit': [de(8, 15)],
    'orden/mascara/un-bit/uno': [de(8, 10)],
    'orden/mascara/un-bit/uno/sufijo': [de(9, 10)],
    'orden/mascara/un-bit/correr': [de(11, 13)],
    'orden/mascara/un-bit/k': [de(14, 15)],
  },
  piezas: [
    {
      id: 'orden',
      padre: null,
      nombre: 'La sentencia entera',
      categoria: 'norma',
      queEs: 'Cambia `p` de forma que el bit del lugar `k` quede a 0 y los demás sigan como estaban.',
      porQue:
        'Los nueve permisos de un archivo van juntos en un entero. Quitar uno no puede llevarse por delante los otros ocho.',
      detalle: ['Si el bit ya estaba apagado, no pasa nada. La misma sentencia vale sin preguntar antes.'],
      termino: 'mascara-de-bits',
    },
    {
      id: 'orden/p',
      padre: 'orden',
      nombre: '`p`',
      categoria: 'norma',
      queEs: 'El entero sin signo que guarda los bits. Se lee al empezar y se escribe al acabar.',
      porQue: 'Aparece una sola vez, y aun así hace de operando y de sitio donde se guarda el resultado.',
    },
    {
      id: 'orden/guardar',
      padre: 'orden',
      nombre: '`&=`',
      categoria: 'norma',
      queEs: 'Hace un `&` bit a bit entre `p` y lo que hay a la derecha, y guarda el resultado en `p`.',
      porQue:
        'Con `&`, donde la máscara tiene un 1 queda el bit de `p` y donde tiene un 0 queda un 0. Es lo que hace falta para borrar uno solo.',
      detalle: [
        '`p &= m` es `p = p & m`, escribiendo `p` una vez.',
        'Con `|=` en su lugar no se podría apagar nada, porque un «o» solo sabe poner unos.',
      ],
      cita: { recurso: C23, lugar: '§6.5.17.3 y §6.5.11' },
    },
    {
      id: 'orden/mascara',
      padre: 'orden',
      nombre: 'La máscara',
      categoria: 'norma',
      queEs: 'Un número con todos los bits a 1 menos uno, el del lugar `k`.',
      porQue: 'Al revés que para encender un bit, aquí los unos marcan lo que hay que respetar.',
      cifras: [
        {
          nombre: 'con `k` = 2, los nueve bits bajos',
          valor: '111111011',
          categoria: 'norma',
        },
      ],
      termino: 'mascara-de-bits',
    },
    {
      id: 'orden/mascara/invertir',
      padre: 'orden/mascara',
      nombre: '`~`',
      categoria: 'norma',
      queEs: 'Da la vuelta a todos los bits de lo que tiene a su derecha.',
      porQue:
        'Escribir a mano un número con 31 unos y un cero es buscarse un error. Es más fácil escribir el contrario e invertirlo.',
      detalle: [
        'Invierte los 32 bits de un `unsigned`, también los que en este programa no se usan. Los de arriba quedan a 1, y con `&` eso quiere decir que se respetan.',
      ],
      cita: { recurso: C23, lugar: '§6.5.4.3' },
    },
    {
      id: 'orden/mascara/parentesis',
      padre: 'orden/mascara',
      nombre: 'Los paréntesis',
      categoria: 'norma',
      queEs: 'Obligan a correr el 1 antes de invertir.',
      porQue:
        '`~` se aplica antes que `<<`, así que sin ellos se invertiría el `1u` y se correría el resultado.',
      sinElla:
        '`~1u << 2` corre dos lugares un número acabado en `1110` y deja `111000`. Con esa máscara se apagan los bits 0, 1 y 2, y el programa no da ningún error.',
    },
    {
      id: 'orden/mascara/un-bit',
      padre: 'orden/mascara',
      nombre: '`1u << k`',
      categoria: 'norma',
      queEs: 'Un número con un único 1, en el lugar `k`. Vale 2 elevado a `k`.',
      porQue: 'Señala el bit por su lugar, contando desde 0 por la derecha, sin tener que saber cuánto pesa.',
      cifras: [
        {
          nombre: 'con `k` = 2, los nueve bits bajos',
          valor: '000000100',
          categoria: 'norma',
        },
      ],
      termino: 'desplazamiento-de-bits',
      cita: { recurso: C23, lugar: '§6.5.8, párr. 4' },
    },
    {
      id: 'orden/mascara/un-bit/uno',
      padre: 'orden/mascara/un-bit',
      nombre: '`1u`',
      categoria: 'norma',
      queEs: 'El número uno, sin signo. En binario, ceros y un 1 al final.',
      porQue: 'Es el bit que se va a correr hasta su sitio.',
    },
    {
      id: 'orden/mascara/un-bit/uno/sufijo',
      padre: 'orden/mascara/un-bit/uno',
      nombre: 'La `u`',
      categoria: 'norma',
      queEs: 'Dice que la constante es `unsigned int` y no `int`.',
      porQue:
        'Con `k` igual a 31, un `1` con signo tendría que llegar a 2 147 483 648, que no cabe en un `int` de 32 bits.',
      sinElla:
        'Para `k` de 0 a 30 no cambia nada. Con 31, `1 << 31` es comportamiento indefinido. GCC cuenta en su manual (§4.5) que no se aprovecha de ello, así que con él saldrá lo esperado y no te enterarás del error.',
      termino: 'entero-sin-signo',
      cita: { recurso: C23, lugar: '§6.5.8, párr. 4' },
    },
    {
      id: 'orden/mascara/un-bit/correr',
      padre: 'orden/mascara/un-bit',
      nombre: '`<<`',
      categoria: 'norma',
      queEs: 'Corre los bits de la izquierda tantos lugares como diga lo que hay a su derecha.',
      porQue: 'Deja elegir el bit cuando el programa ya está en marcha, con una variable.',
      termino: 'desplazamiento-de-bits',
      cita: { recurso: C23, lugar: '§6.5.8' },
    },
    {
      id: 'orden/mascara/un-bit/k',
      padre: 'orden/mascara/un-bit',
      nombre: '`k`',
      categoria: 'norma',
      queEs: 'El lugar del bit que se apaga. El 0 es el de la derecha.',
      porQue: 'Con un solo número se nombra cualquiera de los 32 bits.',
      detalle: [
        'Tiene que estar entre 0 y 31. Con 32 o más, o con un número negativo, el desplazamiento es comportamiento indefinido.',
      ],
      cita: { recurso: C23, lugar: '§6.5.8, párr. 3' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'orden/mascara/un-bit/k',
      hacia: 'orden/mascara/un-bit/correr',
      explicacion: 'Decide cuántos lugares se mueve el 1, y con eso, qué bit se apaga.',
    },
    {
      tipo: 'alimenta',
      desde: 'orden/mascara/un-bit/uno',
      hacia: 'orden/mascara/un-bit/correr',
      explicacion: 'Es el bit que se corre.',
    },
    {
      tipo: 'alimenta',
      desde: 'orden/mascara/un-bit',
      hacia: 'orden/mascara/invertir',
      explicacion: 'Le llega un número con un solo 1 y sale otro con un solo 0, en el mismo lugar.',
    },
    {
      tipo: 'necesita',
      desde: 'orden/mascara',
      hacia: 'orden/mascara/parentesis',
      explicacion: 'Sin ellos la máscara tiene ceros de más.',
    },
    {
      tipo: 'necesita',
      desde: 'orden/mascara/un-bit',
      hacia: 'orden/mascara/un-bit/uno/sufijo',
      explicacion: 'Solo se nota en el bit 31, que es el de signo si la constante lo lleva.',
    },
    {
      tipo: 'alimenta',
      desde: 'orden/mascara',
      hacia: 'orden/guardar',
      explicacion: 'Dice qué bits se quedan y cuál se borra.',
    },
    {
      tipo: 'controla',
      desde: 'orden/guardar',
      hacia: 'orden/p',
      explicacion: 'Lee sus bits, se queda con los que respeta la máscara y vuelve a escribirlos.',
    },
  ],
  recorridos: [
    {
      id: 'apagar-el-bit-dos',
      titulo: 'Apagar el bit 2 de `111100100`',
      pasos: [
        {
          pieza: 'orden/mascara/un-bit/uno',
          texto: 'Se empieza por un uno, `000000001`. (Aquí se ven solo los nueve bits bajos.)',
        },
        {
          pieza: 'orden/mascara/un-bit',
          texto: 'Corrido dos lugares queda `000000100`, con el 1 en el bit que se quiere apagar.',
        },
        {
          pieza: 'orden/mascara/invertir',
          texto: 'Invertido es `111111011`. Ahora ese bit es el único que está a 0.',
        },
        {
          pieza: 'orden/guardar',
          texto: '`111100100` y `111111011` solo coinciden en los cuatro unos de la izquierda.',
        },
        {
          pieza: 'orden/p',
          texto: 'En `p` queda `111100000`, que es lo que escribe el programa.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: C23, lugar: '§6.5.4.3, §6.5.8, §6.5.11 y §6.5.17.3' }],
};

export default diseccion;
