import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Quien } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const PAGINAS = 4;
const leer = (proceso: Quien, pagina: number): Accion => ({ tipo: 'leer', proceso, pagina });
const escribir = (proceso: Quien, pagina: number): Accion => ({ tipo: 'escribir', proceso, pagina });
const enTodas = (hacer: typeof leer, proceso: Quien): readonly Accion[] =>
  Array.from({ length: PAGINAS }, (_, pagina) => hacer(proceso, pagina));

const FORK: Accion = { tipo: 'fork' };
const ACABAR: Accion = { tipo: 'acabar' };

const con = (
  guion: readonly Accion[],
  alDividirse: Configuracion['alDividirse'] = 'compartir',
): Configuracion => ({ paginas: PAGINAS, alDividirse, guion });

const fallosDe = ({ estado }: Final<Estado>): number => estado.padre.fallos + (estado.hijo?.fallos ?? 0);
const copiasDe = ({ estado }: Final<Estado>): number => estado.padre.copias + (estado.hijo?.copias ?? 0);

/** Qué número es mayor: 0 si el primero, 1 si son iguales y 2 si el segundo. */
const comparar = (primero: number, segundo: number): number => 1 - Math.sign(primero - segundo);

const COMPARTIR_O_COPIAR = ['Promete la copia', 'Copia todo'] as const;

const YA_DIVIDIDOS: readonly Accion[] = [...enTodas(escribir, 'padre'), FORK];
const HIJO_CON_PRISA: readonly Accion[] = [FORK, ACABAR, ...enTodas(escribir, 'padre')];
const ESCRIBEN_LOS_DOS: readonly Accion[] = [
  FORK,
  ...enTodas(escribir, 'hijo'),
  ...enTodas(escribir, 'padre'),
];

export const escenarios: readonly [Escena, ...Escena[]] = [
  {
    id: 'fork-y-escribir',
    titulo: 'Un fork y cinco escrituras',
    invitacion:
      'El padre ha escrito en sus cuatro páginas y va a hacer `fork`. Después, los dos escriben en algunas. En cada fallo, mira cuántos usan el marco antes de decidir si hará falta una copia.',
    configuracion: con([
      FORK,
      leer('hijo', 0),
      escribir('hijo', 0),
      escribir('padre', 0),
      escribir('hijo', 1),
      ACABAR,
      escribir('padre', 1),
      escribir('padre', 2),
    ]),
    preparacion: enTodas(escribir, 'padre'),
    horizonte: 8,
    fotogramas: [0, 1, 3, 4, 6, 8],
    prediccion: {
      segun: 'esta-historia',
      pregunta: '¿Cuántas páginas se copian con las cinco escrituras que hay después del `fork`?',
      opciones: ['Una por cada escritura', 'Todas las del padre', 'Menos páginas que escrituras'],
      correcta: ([final]) => {
        const { padre, hijo } = final.estado;
        const despues = fallosDe(final) - padre.entradas.length;
        if (padre.copias + (hijo?.copias ?? 0) === despues) return 0;
        return copiasDe(final) === padre.entradas.length ? 1 : 2;
      },
      explicacion: ([final]) =>
        `Se copian ${String(copiasDe(final))}. Las hace el hijo en las dos páginas en las que escribe. El padre falla en tres, pero en ese momento ya no comparte su marco con nadie, en la primera porque el hijo se llevó una copia y en las otras porque ha acabado. Basta con devolverle el permiso.`,
    },
  },
  {
    id: 'leer-antes-de-escribir',
    titulo: 'Leer antes de escribir',
    invitacion:
      'El proceso lee sus cuatro páginas recién pedidas y luego escribe en ellas. Mira a qué marco llevan las entradas después de leer.',
    configuracion: con([...enTodas(leer, 'padre'), ...enTodas(escribir, 'padre')]),
    horizonte: 8,
    fotogramas: [0, 1, 4, 5, 8],
    comparar: {
      rotulos: ['Lee y escribe', 'Solo escribe'],
      configuracion: con(enTodas(escribir, 'padre')),
    },
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuál de los dos programas tiene más fallos?',
      opciones: ['El que lee y escribe', 'Los dos tienen los mismos', 'El que solo escribe'],
      correcta: ([lee, escribe]) => comparar(fallosDe(lee), fallosDe(escribe)),
      explicacion: ([lee, escribe]) =>
        `Leyendo antes hay ${String(fallosDe(lee))} fallos, y escribiendo directamente, ${String(fallosDe(escribe))}. La lectura solo consigue el marco de ceros, que no sirve para escribir, y hay que volver a fallar para conseguir uno propio.`,
    },
  },
  {
    id: 'el-hijo-se-va',
    titulo: 'El hijo se va enseguida',
    invitacion:
      'Es lo que hace un intérprete de órdenes. Lanza un hijo que cambia toda su memoria por la de otro programa. Aquí el hijo acaba nada más nacer y el padre sigue escribiendo.',
    configuracion: con(HIJO_CON_PRISA),
    preparacion: enTodas(escribir, 'padre'),
    horizonte: 6,
    fotogramas: [0, 1, 2, 6],
    comparar: { rotulos: COMPARTIR_O_COPIAR, configuracion: con(HIJO_CON_PRISA, 'copiar-todo') },
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Qué manera de hacer `fork` le cuesta más fallos al padre?',
      opciones: ['Prometer la copia', 'Las dos le cuestan los mismos', 'Copiar todo'],
      correcta: ([promete, copia]) => comparar(fallosDe(promete), fallosDe(copia)),
      explicacion: ([promete, copia]) =>
        `Prometiendo la copia, el padre acaba con ${String(fallosDe(promete))} fallos, y copiando todo, con ${String(fallosDe(copia))}. A cambio, la primera copia ${String(copiasDe(promete))} páginas, y la segunda, ${String(copiasDe(copia))} que nadie llega a usar.`,
    },
  },
  {
    id: 'los-dos-escriben',
    titulo: 'Los dos escriben en todo',
    invitacion:
      'El hijo escribe en las cuatro páginas y después lo hace el padre. Lleva la cuenta de las copias en las dos historias.',
    configuracion: con(ESCRIBEN_LOS_DOS),
    preparacion: enTodas(escribir, 'padre'),
    horizonte: 9,
    fotogramas: [0, 1, 5, 9],
    comparar: { rotulos: COMPARTIR_O_COPIAR, configuracion: con(ESCRIBEN_LOS_DOS, 'copiar-todo') },
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Qué manera de hacer `fork` copia más páginas en este caso?',
      opciones: ['Prometer la copia', 'Las dos copian las mismas', 'Copiar todo'],
      correcta: ([promete, copia]) => comparar(copiasDe(promete), copiasDe(copia)),
      explicacion: ([promete, copia]) =>
        `Prometiendo la copia se copian ${String(copiasDe(promete))}, y copiando todo, ${String(copiasDe(copia))}. Lo que cambia son los fallos: ${String(fallosDe(promete))} con la promesa y ${String(fallosDe(copia))} sin ella. Cuando los dos van a escribir en todo, prometer sale más caro.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Libre',
    invitacion:
      'El padre ha escrito en sus cuatro páginas y ha hecho `fork`. Elige quién lee, quién escribe y en qué página, o deja que escriba el hijo en todas y luego el padre.',
    // El guion empieza por la preparación, para que al hacerla se gaste ella y no las escrituras de después.
    configuracion: con([...YA_DIVIDIDOS, ...enTodas(escribir, 'hijo'), ...enTodas(escribir, 'padre')]),
    preparacion: YA_DIVIDIDOS,
    horizonte: 40,
    fotogramas: [0, 4, 8],
  },
];
