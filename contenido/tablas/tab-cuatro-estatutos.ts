import type { TablaExplicada, Visto } from '#dominio/explicaciones/tabla.ts';

const C17 = '07-spec-2018-wg14-c17-n2310';
const C23 = '04-especificacion-2024-wg14-c23-n3220';
const C2Y = '07-spec-2026-wg14-c2y-n3998';
const PROYECTOS = '07-spec-2026-wg14-projects';
const CAMBIA = 'Quién puede cambiarlo';
const CITA = 'Cómo se cita';
const HOY = 'Qué dice hoy de `_Countof`';

const compila = (linea: string): Visto => ({ ejemplo: 'historia-de-c/c2y-hoy', linea });
const edicion = (linea: string): Visto => ({ ejemplo: 'historia-de-c/que-edicion', linea });

const tabla: TablaExplicada = {
  id: 'tab-cuatro-estatutos',
  filas: [
    {
      id: 'norma',
      rotulo: 'Norma publicada',
      causa:
        'Es el texto que se ha votado y tiene número de ISO y año. Cuando dos compiladores no están de acuerdo, se mira aquí.',
      relaciones: [
        { con: 'borrador', explicacion: 'Cada edición fue antes un borrador que dejó de cambiar.' },
        {
          con: 'compilador',
          explicacion: 'Es con lo que el compilador se compara. No lo obliga a tenerla entera.',
        },
      ],
      citas: [{ recurso: PROYECTOS, lugar: '«Revision of the C standard»' }],
      celdas: [
        {
          columna: CAMBIA,
          causa:
            'Mucha gente ha comprado el documento y ha escrito programas contando con él. Si cambiara, no valdría para eso.',
          despues: [
            'Los errores que se encuentran se apuntan aparte, y se arreglan en la edición siguiente.',
          ],
          casos: [
            {
              cuando: 'Los errores son muchos',
              pasa: 'Se publica una edición solo para corregirlos. Es lo que fue C17.',
              visto: edicion('c17             201710'),
            },
          ],
        },
        {
          columna: CITA,
          causa:
            'Los apartados cambian de número entre ediciones, así que sin la edición el número no sirve.',
          casos: [
            {
              cuando: 'Buscas «Function calls»',
              pasa: 'En C17 es §6.5.2.2 y en C23, §6.5.3.3.',
              visto: null,
            },
          ],
          citas: [
            { recurso: C17, lugar: '§6.5.2.2' },
            { recurso: C23, lugar: '§6.5.3.3' },
          ],
        },
        {
          columna: HOY,
          causa: 'La última edición es C23, y `_Countof` se aceptó después de cerrarla.',
          casos: [
            {
              cuando: 'Compilas con `-std=c23 -pedantic-errors`',
              pasa: 'Los dos compiladores lo rechazan. GCC, además, porque no lo tiene.',
              visto: compila('countof    compila    no                   compila'),
            },
          ],
        },
      ],
    },
    {
      id: 'borrador',
      rotulo: 'Borrador de trabajo',
      causa: 'Es la norma entera como quedaría si se publicara hoy.',
      relaciones: [
        {
          con: 'propuesta',
          explicacion: 'Está hecho con las propuestas que el comité ha aceptado, y las nombra en la portada.',
        },
      ],
      citas: [{ recurso: C2Y, lugar: 'portada, pp. i a iv' }],
      celdas: [
        {
          columna: CAMBIA,
          causa:
            'Después de cada reunión se añaden las propuestas aceptadas y se saca otro documento, con otro número.',
          casos: [
            {
              cuando: 'Lees el de una edición que aún no tiene fecha',
              pasa: 'Hasta su número está sin poner, y cada compilador usa el que quiere.',
              visto: edicion('c2y             202500'),
            },
          ],
        },
        {
          columna: CITA,
          causa: 'El número N identifica un texto concreto. Decir solo «C2y» no dice de qué día.',
        },
        {
          columna: HOY,
          causa: 'Lo define en §6.5.4.5, junto a `sizeof` y `alignof`.',
          casos: [
            {
              cuando: 'Se lo das a un puntero',
              pasa: 'No compila, porque solo acepta arrays y tipos de array.',
              visto: null,
            },
          ],
          citas: [{ recurso: C2Y, lugar: '§6.5.4.5, párrs. 1 y 5' }],
        },
      ],
    },
    {
      id: 'propuesta',
      rotulo: 'Propuesta',
      causa:
        'Es lo que alguien pide que se cambie, con sus razones y con el texto exacto que habría que poner.',
      relaciones: [
        {
          con: 'compilador',
          explicacion: 'Las tablas de los compiladores dicen qué propuestas han programado, por su número.',
        },
      ],
      citas: [{ recurso: C2Y, lugar: 'portada, pp. ii y iii' }],
      celdas: [
        {
          columna: CAMBIA,
          causa:
            'Es de su autor, que la reescribe con lo que le dicen en las reuniones. Cada versión lleva un número nuevo.',
          casos: [
            {
              cuando: 'El comité no la acepta',
              pasa: 'No sale en la portada del borrador siguiente, que nombra las aceptadas. Su número no avisa de eso.',
              visto: null,
            },
          ],
          citas: [{ recurso: C2Y, lugar: 'portada, pp. ii y iii' }],
        },
        {
          columna: CITA,
          causa: 'Basta con el número. El título puede cambiar de una versión a otra.',
        },
        {
          columna: HOY,
          causa: 'N3469 es la que le cambió el nombre. En N3369, la que lo propuso, se llamaba `_Lengthof`.',
          citas: [{ recurso: C2Y, lugar: 'portada, p. iii' }],
        },
      ],
    },
    {
      id: 'compilador',
      rotulo: 'Compilador',
      causa: 'Es lo que hay en tu máquina, y lo único que puedes ejecutar.',
      relaciones: [
        {
          con: 'borrador',
          explicacion: 'Puede adelantarse y programar algo que todavía no se ha publicado.',
        },
      ],
      celdas: [
        {
          columna: CAMBIA,
          causa: 'Su equipo decide qué añade en cada versión, y por dónde empieza.',
          casos: [
            {
              cuando: 'Dos equipos eligen distinto',
              pasa: 'GCC 15.2 tiene los bucles con nombre y no `_Countof`.',
              visto: compila('bucles     compila    no                   compila'),
            },
          ],
        },
        {
          columna: CITA,
          causa:
            'Hacen falta la versión y las opciones. Con otra opción, el mismo compilador contesta otra cosa.',
          casos: [
            {
              cuando: 'Lo llamas sin `-std`',
              pasa: 'Elige él, y cada uno elige una edición.',
              visto: edicion('clang  201710'),
            },
          ],
        },
        {
          columna: HOY,
          causa: 'Llegó en Clang 21, y GCC lo anuncia para la versión 16.',
          casos: [
            {
              cuando: 'Compilas con GCC 15.2',
              pasa: 'Dice que nadie ha declarado `_Countof`.',
              visto: compila('countof    no         no                   no'),
            },
          ],
          citas: [
            { recurso: '07-spec-2026-gcc-c-status', lugar: '«_Countof»' },
            { recurso: '07-spec-2026-clang-c-status', lugar: '«_Countof operator»' },
          ],
        },
      ],
    },
  ],
};

export default tabla;
