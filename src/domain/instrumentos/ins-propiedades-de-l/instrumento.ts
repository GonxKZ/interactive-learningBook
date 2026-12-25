import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

/** El resto, sin usar `%`. Divide, y ahí está el problema. */
export const RESTO: Configuracion = {
  funcion: `fn resto(a: Ent, b: Ent) -> Ent {
    devuelve a - a / b * b;
}`,
  regla: `fn propiedad(a: Ent, b: Ent) -> Bool {
    devuelve b == 0 o resto(a, b) == a % b;
}`,
  dicho: 'da lo mismo que `%`',
  nombres: ['a', 'b'],
  generador: 'bordes',
  semilla: 10,
  lote: 50,
  tope: 2000,
};

/** Un `Num` no puede guardar todos los `Ent`. */
export const IDA_Y_VUELTA: Configuracion = {
  funcion: `fn vuelve(n: Ent) -> Ent {
    devuelve ent(num(n));
}`,
  regla: `fn propiedad(n: Ent) -> Bool {
    devuelve vuelve(n) == n;
}`,
  dicho: 'sale el mismo número',
  nombres: ['n'],
  generador: 'bordes',
  semilla: 1,
  lote: 10,
  tope: 500,
};

/** Cuando `n` se pasa tendría que devolver el tope, y devuelve cero. */
const RECORTA = `fn recorta(n: Ent, tope: Ent) -> Ent {
    si n < 0 { devuelve 0; }
    si n > tope { devuelve 0; }
    devuelve n;
}`;
export const RECORTE: Configuracion = {
  funcion: RECORTA,
  regla: `fn propiedad(n: Ent, tope: Ent) -> Bool {
    sea sale = recorta(n, tope);
    devuelve tope < 0 o (sale >= 0 y sale <= tope);
}`,
  dicho: 'sale un número entre 0 y el tope',
  nombres: ['n', 'tope'],
  generador: 'bordes',
  semilla: 2,
  lote: 20,
  tope: 400,
};
export const RECORTE_ESTRICTO: Configuracion = {
  ...RECORTE,
  regla: `fn propiedad(n: Ent, tope: Ent) -> Bool {
    sea sale = recorta(n, tope);
    si tope < 0 { devuelve cierto; }
    si n > tope { devuelve sale == tope; }
    devuelve sale >= 0 y sale <= tope;
}`,
  dicho: 'sale un número entre 0 y el tope, y si `n` se pasa, el tope',
};

export const mesaDePropiedades: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-propiedades-de-l',
    titulo: 'Una regla y muchos casos',
    resumen:
      'Una función escrita en L y una regla que tendría que cumplir. La mesa inventa casos y la ejecuta con cada uno. Si alguno no cumple la regla, busca otro más pequeño que tampoco la cumpla. También puedes proponer tú un caso.',
    representa: [
      'Que una regla se prueba con muchos casos que nadie ha escrito.',
      'Que encontrar un fallo depende de dónde salen los números.',
      'Cómo se encoge un caso, paso a paso, hasta que no hay otro más pequeño que falle.',
    ],
    omite: [
      'Los casos que no son números. Con listas, textos o programas también hay que saber inventarlos y encogerlos.',
      'Que un caso pequeño no tiene por qué ser el más pequeño de todos. Aquí se cambia un número cada vez.',
    ],
    fuentes: [{ recurso: '06-2000-claessen-hughes-quickcheck', lugar: '§2 y §3, pp. 2 a 4' }],
  },
  motor,
  escenarios: [
    {
      id: 'parejo-o-bordes',
      titulo: 'De dónde salen los números',
      invitacion:
        'Alguien ha escrito el resto de una división sin usar `%`. La regla dice que tiene que dar lo mismo. A un lado, cualquier número de 64 bits tiene las mismas posibilidades. Al otro salen a menudo los de los bordes. Si tocas un sitio del mapa, se prueba con ese caso.',
      configuracion: { ...RESTO, generador: 'parejo' },
      comparar: { rotulos: ['Todos por igual', 'Con los bordes'], configuracion: RESTO },
      horizonte: 60,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Quién encontrará un caso que no cumpla la regla?',
        opciones: ['Ninguno', 'Solo el de los bordes', 'Los dos'],
        correcta: ([{ estado: parejo }, { estado: bordes }]) =>
          bordes.menor === null ? 0 : parejo.menor === null ? 1 : 2,
        explicacion: ([{ estado: parejo }, { estado: bordes }]) =>
          `${parejo.menor === null ? `Con todos por igual, ${parejo.probados} casos y ninguno falla` : 'Con todos por igual también ha salido uno'}. Con los bordes, ${bordes.menor === null ? 'tampoco ha salido' : `ha salido en el caso ${bordes.probados}`}. Hace falta que \`a\` sea el menor de todos y \`b\` valga −1, y el cociente de esos dos no cabe.`,
      },
      fotogramas: [0, 2, 5, 10, 40],
    },
    {
      id: 'encoger',
      titulo: 'Encoger un caso',
      invitacion:
        'Un entero se convierte en `Num` y se vuelve a convertir en entero. La regla dice que tiene que salir el mismo. Cuando aparezca uno que no vuelve igual, mira en qué número acaba. Luego puedes cambiarle un bit y ver si también falla.',
      configuracion: IDA_Y_VUELTA,
      horizonte: 60,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cómo será el número más pequeño que no vuelve igual?',
        opciones: [
          'De una o dos cifras',
          'De unas nueve cifras',
          'De dieciséis cifras o más',
          'Todos vuelven igual',
        ],
        correcta: ([{ estado }]) => {
          const cifras = estado.menor?.caso[0]?.replace('-', '').length ?? 0;
          return cifras === 0 ? 3 : cifras < 3 ? 0 : cifras < 16 ? 1 : 2;
        },
        explicacion: ([{ estado }]) =>
          estado.menor === null
            ? 'No ha salido ninguno.'
            : `Acaba en ${estado.menor.caso[0] ?? ''}. Es 2⁵³ + 1, el primer entero que un \`Num\` no puede guardar, y se ha llegado a él sin saber nada de cómo se guardan los \`Num\`.`,
      },
      fotogramas: [0, 1, 2, 12, 38],
    },
    {
      id: 'regla-floja',
      titulo: 'Una regla que se queda corta',
      invitacion:
        '`recorta` tendría que dejar un número entre 0 y un tope. Está mal, y se ve si la lees despacio. Las dos reglas prueban la misma función con los mismos casos, y tocando el mapa pruebas con el que quieras.',
      configuracion: RECORTE,
      comparar: {
        rotulos: ['Que salga entre 0 y el tope', 'Y si se pasa, el tope'],
        configuracion: RECORTE_ESTRICTO,
      },
      horizonte: 40,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuál de las dos reglas se dará cuenta?',
        opciones: ['Las dos', 'Solo la segunda', 'Ninguna'],
        correcta: ([{ estado: floja }, { estado: estricta }]) =>
          estricta.menor === null ? 2 : floja.menor === null ? 1 : 0,
        explicacion: ([{ estado: floja }, { estado: estricta }]) =>
          `La primera ${floja.menor === null ? `ha dado por buenos ${floja.probados} casos` : 'también se ha dado cuenta'}. Cuando \`n\` se pasa del tope la función devuelve cero, y el cero está entre 0 y el tope. La segunda ${estricta.menor === null ? 'tampoco lo ve' : `lo ve, y encoge el fallo hasta ${escribirCaso(estricta)}`}.`,
      },
      fotogramas: [0, 1, 2, 6, 20],
    },
  ],
};

function escribirCaso({ nombres, menor }: Estado): string {
  return nombres.map((nombre, lugar) => `\`${nombre}\` = ${menor?.caso[lugar] ?? ''}`).join(' y ');
}

export default registrar(mesaDePropiedades);
