/** Las escenas de la mesa `ocupacion`. Las respuestas y las cifras salen de lo que ha hecho el SM en cada historia. */
import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { decimal } from '../comun/cifras.ts';
import { ritmoDe } from './lanzamiento.ts';
import type { Lanzamiento } from './lanzamiento.ts';
import type { AccionDeOcupacion, ConfiguracionDeOcupacion, EstadoDeOcupacion } from './motor.ts';
import { repartoDe } from './programa.ts';
import type { Programa } from './programa.ts';

type Escena = Escenario<ConfiguracionDeOcupacion, EstadoDeOcupacion, AccionDeOcupacion>;
type Acabada = Final<EstadoDeOcupacion>;

const cadenas = (tamano: number): Programa => ({ nombre: 'cadenas', tamano, tope: null });
const tesela = (tamano: number, tope: number | null = null): Programa => ({ nombre: 'tesela', tamano, tope });

const CICLO = { tipo: 'seguir', hasta: 'un-ciclo' } as const;
const FINAL = { tipo: 'seguir', hasta: 'el-final' } as const;
const mandar = (bloques: number): AccionDeOcupacion => ({ tipo: 'mandar', bloques });

/** El último lanzamiento que cumple una condición. */
function hecho({ estado }: Acabada, cual: (uno: Lanzamiento) => boolean): Lanzamiento {
  const suyo = estado.hechos.findLast(cual);
  if (suyo === undefined) throw new RangeError('Ese lanzamiento no ha acabado en esta historia');
  return suyo;
}

/** Warps que caben a la vez en un lanzamiento. */
const caben = ({ programa, registros }: Lanzamiento): number => repartoDe(programa, registros).warps;
const ciclos = ({ ciclos: suyos }: Lanzamiento): string => decimal(suyos, 0);

const unRegistroMas: Escena = {
  id: 'un-registro-mas',
  titulo: 'Un registro más',
  invitacion:
    'Los hilos de este kernel usan 40 registros, y el SM se llena: 48 warps. Déjalo acabar y cámbialo para que cada hilo use 41.',
  configuracion: {
    programa: cadenas(1),
    registros: 40,
    bloques: 12,
    guion: [FINAL, { tipo: 'registros', registros: 41 }, FINAL],
  },
  horizonte: 8,
  fotogramas: [0, 1, 2, 3],
  prediccion: {
    pregunta: '¿Cuántos warps se quedan fuera cuando cada hilo usa un registro más?',
    opciones: ['Ninguno', 'Uno', 'Cuatro', 'Ocho'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const fuera = 48 - caben(hecho(final, ({ registros }) => registros === 41));
      return [0, 1, 4, 8].indexOf(fuera);
    },
    explicacion: ([final]) => {
      const [antes, ahora] = [40, 41].map((n) => hecho(final, ({ registros }) => registros === n));
      if (antes === undefined || ahora === undefined) return '';
      return `Quedan fuera ${String(caben(antes) - caben(ahora))}. Los registros se dan de ocho en ocho a cada hilo, así que pedir 41 es gastar 48. Cada parte del SM pierde dos warps, y entre las cuatro son ocho. Mira ahora lo que tarda: ${ciclos(antes)} ciclos con 40 registros y ${ciclos(ahora)} con 41. Los dos bloques que esperan entran en cuanto acaba alguno, y mientras tanto los que hay dentro no dejan ni un ciclo libre.`;
    },
  },
};

const cuantosHacenFalta: Escena = {
  id: 'cuantos-hacen-falta',
  titulo: 'Cuántos hacen falta',
  invitacion:
    'Un bloque solo, un warp en cada parte del SM. Pasa los primeros ciclos de uno en uno y mira cuántos se pierden. Después mándale dos bloques, y cuatro.',
  configuracion: {
    programa: cadenas(1),
    bloques: 1,
    guion: [CICLO, CICLO, CICLO, CICLO, CICLO, FINAL, mandar(2), FINAL, mandar(4), FINAL],
  },
  horizonte: 14,
  fotogramas: [0, 1, 2, 5, 10],
  prediccion: {
    pregunta: '¿Cuánto más tardan cuatro bloques que uno, si son cuatro veces más trabajo?',
    opciones: ['Cuatro veces más', 'El doble', 'Casi lo mismo'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const [uno, cuatro] = [1, 4].map((n) => hecho(final, ({ bloques }) => bloques === n).ciclos);
      const razon = (cuatro ?? Number.NaN) / (uno ?? Number.NaN);
      if (razon > 3) return 0;
      return razon > 1.5 ? 1 : 2;
    },
    explicacion: ([final]) => {
      const de = (n: number): Lanzamiento => hecho(final, ({ bloques }) => bloques === n);
      return `Un bloque acaba en ${ciclos(de(1))} ciclos y cuatro, en ${ciclos(de(4))}. El resultado de una cuenta tarda 4 ciclos en poder usarse, y un warp solo no tiene otra cosa que hacer mientras lo espera. Otros tres warps llenan ese hueco sin quitarle nada. Como hay cuatro partes, el SM se llena con 4 × 4 = 16 warps, aunque en él quepan 48.`;
    },
  },
};

const elQuinto: Escena = {
  id: 'el-quinto-bloque',
  titulo: 'El quinto bloque',
  invitacion:
    'Con cuatro bloques el SM no pierde ningún ciclo. Mándale uno más y sigue cada bloque hasta que acabe.',
  configuracion: {
    programa: cadenas(1),
    bloques: 4,
    guion: [
      FINAL,
      mandar(5),
      { tipo: 'seguir', hasta: 'un-bloque' },
      { tipo: 'seguir', hasta: 'un-bloque' },
      { tipo: 'seguir', hasta: 'un-bloque' },
      { tipo: 'seguir', hasta: 'un-bloque' },
      FINAL,
    ],
  },
  horizonte: 12,
  fotogramas: [0, 1, 3, 6, 7],
  prediccion: {
    pregunta: '¿Cuánto más tardan cinco bloques que cuatro, si son un 25 % más de trabajo?',
    opciones: ['Lo mismo', 'Un 25 % más', 'El doble'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const [cuatro, cinco] = [4, 5].map((n) => hecho(final, ({ bloques }) => bloques === n).ciclos);
      const razon = (cinco ?? Number.NaN) / (cuatro ?? Number.NaN);
      if (razon < 1.1) return 0;
      return razon < 1.6 ? 1 : 2;
    },
    explicacion: ([final]) => {
      const de = (n: number): Lanzamiento => hecho(final, ({ bloques }) => bloques === n);
      return `Tardan el doble: ${ciclos(de(5))} ciclos en vez de ${ciclos(de(4))}. El planificador atiende antes al bloque que entró primero, y los cuatro primeros se bastan para llenar todos los ciclos. El quinto no lanza nada hasta que acaban, y entonces corre solo y pierde tres ciclos de cada cuatro. En la tarjeta pasa lo mismo: con 4 bloques salen 3,75 cuentas por ciclo, con 5 salen 2,51 y con 8 vuelven a ser 3,75.`;
    },
  },
};

const cuatroALaVez: Escena = {
  id: 'cuatro-cuentas-a-la-vez',
  titulo: 'Cuatro cuentas a la vez',
  invitacion:
    'Vuelve a haber un bloque solo. Esta vez, en lugar de mandar más warps, dale a cada hilo cuatro cuentas que no dependan unas de otras.',
  configuracion: {
    programa: cadenas(1),
    bloques: 1,
    guion: [FINAL, { tipo: 'poner', programa: cadenas(4) }, CICLO, CICLO, CICLO, CICLO, CICLO, FINAL],
  },
  horizonte: 12,
  fotogramas: [0, 1, 2, 4, 8],
  prediccion: {
    pregunta: '¿Cuánto menos se tarda en hacer las mismas 64 cuentas por hilo en cuatro cadenas de 16?',
    opciones: ['Nada: son las mismas cuentas', 'La mitad', 'Cuatro veces menos'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const [una, cuatro] = [1, 4].map((n) => hecho(final, ({ programa }) => programa.tamano === n).ciclos);
      const razon = (una ?? Number.NaN) / (cuatro ?? Number.NaN);
      if (razon < 1.2) return 0;
      return razon < 3 ? 1 : 2;
    },
    explicacion: ([final]) => {
      const de = (n: number): Lanzamiento => hecho(final, ({ programa }) => programa.tamano === n);
      return `Tarda ${decimal(de(1).ciclos / de(4).ciclos, 1)} veces menos: ${ciclos(de(4))} ciclos en vez de ${ciclos(de(1))}. Mientras llega el resultado de una cadena, el warp lanza la cuenta de otra. Lo que llena el SM son 16 cuentas a la vez, y da igual que las pongan 16 warps con una cada uno o 4 warps con cuatro. Un kernel así necesita cuatro veces menos ocupación para ir igual de deprisa.`;
    },
  },
};

const menosYMas: Escena = {
  id: 'menos-warps-y-mas-deprisa',
  titulo: 'Menos warps y más deprisa',
  invitacion:
    'Dos kernels multiplican las mismas matrices. El primero guarda en registros teselas de 4 × 4 y llena el SM con 48 warps. El segundo guarda teselas de 12 × 12, y solo caben 8.',
  configuracion: {
    programa: tesela(4, 40),
    bloques: 12,
    guion: [FINAL, { tipo: 'poner', programa: tesela(12) }, { tipo: 'seguir', hasta: 'un-bloque' }, FINAL],
  },
  horizonte: 8,
  fotogramas: [0, 1, 2, 3, 4],
  prediccion: {
    pregunta: '¿Qué tarda el segundo en hacer el mismo trabajo, con seis veces menos warps dentro?',
    opciones: ['Unas seis veces más', 'Más o menos lo mismo', 'Casi tres veces menos'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const [pequena, grande] = [4, 12].map(
        (n) => hecho(final, ({ programa }) => programa.tamano === n).ciclos,
      );
      const razon = (grande ?? Number.NaN) / (pequena ?? Number.NaN);
      if (razon > 2) return 0;
      return razon > 0.7 ? 1 : 2;
    },
    explicacion: ([final]) => {
      const de = (n: number): Lanzamiento => hecho(final, ({ programa }) => programa.tamano === n);
      const [pequena, grande] = [de(4), de(12)];
      return `Tarda ${decimal(pequena.ciclos / grande.ciclos, 1)} veces menos: ${ciclos(grande)} ciclos en vez de ${ciclos(pequena)}. El primero lee 8 números para hacer 16 cuentas, y la memoria no da más de sí: por muchos warps que haya, no pasa de ${decimal(ritmoDe(pequena), 2)} cuentas por ciclo. El segundo lee 24 para hacer 144, el triple con cada número, y salen ${decimal(ritmoDe(grande), 2)}. Los registros que le quitan sitio a otros warps son los que le ahorran leer.`;
    },
  },
};

const noCaben: Escena = {
  id: 'cuando-no-caben',
  titulo: 'Cuando no caben',
  invitacion:
    'Las teselas de 6 × 6 gastan 64 registros, y caben 32 warps. Dile al compilador que no pase de 40, para que quepan 48.',
  configuracion: {
    programa: tesela(6),
    bloques: 12,
    guion: [FINAL, { tipo: 'poner', programa: tesela(6, 40) }, FINAL],
  },
  horizonte: 6,
  fotogramas: [0, 1, 2, 3],
  prediccion: {
    pregunta: '¿Qué se gana con esos 16 warps más?',
    opciones: ['Va la mitad más deprisa', 'Tarda lo mismo', 'Tarda varias veces más'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const [sin, con] = [null, 40].map((n) => hecho(final, ({ programa }) => programa.tope === n).ciclos);
      const razon = (con ?? Number.NaN) / (sin ?? Number.NaN);
      if (razon < 0.8) return 0;
      return razon < 1.5 ? 1 : 2;
    },
    explicacion: ([final]) => {
      const de = (n: number | null): Lanzamiento => hecho(final, ({ programa }) => programa.tope === n);
      const [sin, con] = [de(null), de(40)];
      return `Tarda ${decimal(con.ciclos / sin.ciclos, 1)} veces más. Los 36 resultados de cada hilo y los números que está leyendo no caben en 40 registros. El compilador deja 15 resultados en la memoria de la tarjeta, y en cada paso los trae, les suma lo que toca y los devuelve. Eso son 30 viajes más por paso, cuando antes había 12. Traer un resultado cuesta lo mismo que leer un número, pero guardarlo cuesta bastante más: tiene que salir del SM, y los 36 están guardando a la vez. Más warps haciendo cola no arreglan nada.`;
    },
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'A tu aire',
  invitacion:
    'Once kernels, de uno a doce bloques y los registros que quieras. Busca el que menos warps necesita para que no se pierda ningún ciclo.',
  configuracion: { programa: tesela(8), bloques: 12, guion: [] },
  horizonte: 16,
  fotogramas: [0, 1],
};

export const ESCENAS: readonly [Escena, ...Escena[]] = [
  unRegistroMas,
  cuantosHacenFalta,
  elQuinto,
  cuatroALaVez,
  menosYMas,
  noCaben,
  libre,
];
