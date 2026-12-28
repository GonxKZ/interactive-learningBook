/** Las tres vueltas de un bucle entre la CPU y la GPU, y en qué se va cada una. En cada paso se da una. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { escritor } from '#dominio/texto/numeros.ts';
import { dura, vuelta, VUELTAS } from './vueltas.ts';
import type { Cambio, Clase, Encargo, Manera, Rato } from './vueltas.ts';

export type Configuracion = Encargo;

export interface Estado extends Encargo {
  readonly dadas: number;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso =
  | {
      readonly tipo: 'vuelta';
      readonly cual: number;
      readonly ratos: readonly Rato[];
      readonly manera: Manera;
      readonly cambia: Cambio;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'acabado' };

const conTresCifras = escritor({ maximumSignificantDigits: 3 });
export const enTiempo = (ms: number): string => {
  if (ms >= 999.5) return `${conTresCifras(ms / 1000)} s`;
  return ms >= 0.9995 ? `${conTresCifras(ms)} ms` : `${conTresCifras(ms * 1000)} µs`;
};

/** Lo que se va en algo, que puede ser nada. */
export const enTiempoONada = (ms: number): string => (ms === 0 ? 'nada' : enTiempo(ms));

export const ratosDe = (estado: Estado): readonly (readonly Rato[])[] =>
  Array.from({ length: estado.dadas }, (_, cual) => vuelta(estado, cual));
/** Lo que se ha ido en cada cosa entre todas las vueltas dadas. */
export const seVaEn = (estado: Estado, clase: Clase): number =>
  dura(
    ratosDe(estado)
      .flat()
      .filter((rato) => rato.clase === clase),
  );
export const total = (estado: Estado): number => dura(ratosDe(estado).flat());

export const idDeVuelta = (cual: number): IdPieza => `vuelta-${String(cual + 1)}`;
const ORDINALES = ['primera', 'segunda', 'tercera'] as const;
const vueltas = Array.from({ length: VUELTAS }, (_, cual) => cual);
const piezas: readonly IdPieza[] = [...vueltas.map(idDeVuelta), 'copiar', 'fallos', 'calcular', 'total'];

const DICE: Readonly<Record<Clase, { readonly nombre: string; readonly explicacion: string }>> = {
  copiar: {
    nombre: 'Llevar los datos',
    explicacion: 'Lo ha pedido el programa, con una copia o avisando de que los va a usar la GPU.',
  },
  fallos: {
    nombre: 'Atender fallos de página',
    explicacion:
      'Alguien ha tocado una página que estaba en el otro lado, y espera a que el controlador se la traiga. En el programa no hay ninguna línea que lo diga.',
  },
  calcular: { nombre: 'Calcular', explicacion: 'Lo que tarda el kernel con todo en su memoria.' },
};

function decir(estado: Estado, id: IdPieza): Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'> | null {
  const nada = estado.dadas === 0;
  for (const cual of vueltas)
    if (id === idDeVuelta(cual)) {
      const suyos = ratosDe(estado)[cual];
      return {
        nombre: `La ${ORDINALES[cual] ?? ''} vuelta`,
        valor: suyos === undefined ? 'sin dar' : enTiempo(dura(suyos)),
        explicacion:
          suyos === undefined
            ? 'Todavía no ha llegado.'
            : suyos.map(({ clase, quien, ms }) => `${enTiempo(ms)} ${QUE_HACE[clase][quien]}`).join(', ') +
              '.',
      };
    }
  switch (id) {
    case 'copiar':
    case 'fallos':
    case 'calcular':
      return { ...DICE[id], valor: nada ? 'nada todavía' : enTiempoONada(seVaEn(estado, id)) };
    case 'total':
      return {
        nombre: 'Todo el bucle',
        valor: nada ? 'nada todavía' : enTiempo(total(estado)),
        explicacion: `Las ${String(VUELTAS)} vueltas hacen las mismas cuentas de las tres maneras. Lo que cambia es cómo llegan los datos.`,
      };
    default:
      return null;
  }
}

const QUE_HACE: Readonly<Record<Clase, Readonly<Record<Rato['quien'], string>>>> = {
  copiar: { CPU: 'llevando datos', GPU: 'llevando datos' },
  fallos: { CPU: 'con la CPU esperando páginas', GPU: 'con el kernel esperando páginas' },
  calcular: { CPU: 'calculando', GPU: 'calculando' },
};

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const dicho = decir(estado, id);
  return dicho === null ? null : { id, padre: null, partes: [], relaciones: [], ...dicho };
}

function narrar(suceso: Suceso): string {
  if (suceso.tipo === 'acabado') return 'Ya se han dado las tres.';
  const { cual, ratos, manera, cambia } = suceso;
  const tarda = `La vuelta tarda ${enTiempo(dura(ratos))}.`;
  if (cual === 0) {
    const llegan = {
      copiar: 'Los datos están en la CPU y se copian todos.',
      fallos: 'Los datos están en la CPU y nadie los copia. El kernel falla página a página.',
      prefetch: 'Los datos están en la CPU. Antes del kernel se avisa de que los va a usar la GPU.',
    }[manera];
    return `${llegan} ${tarda}`;
  }
  if (cambia === 'nada') return `Nadie los ha tocado y siguen en la GPU. ${tarda}`;
  const que = cambia === 'una' ? 'una página' : 'todas las páginas';
  if (manera === 'copiar')
    return `La CPU ha cambiado ${que} en su copia, y se ${cambia === 'una' ? 'sube solo esa' : 'suben todas'}. ${tarda}`;
  return `La CPU cambia ${que}, que ${cambia === 'una' ? 'estaba' : 'estaban'} en la GPU. ${
    cambia === 'una'
      ? 'Se la traen, y cuando el kernel la necesita falla, y sube otra vez.'
      : 'Vuelven todas, y después van todas otra vez.'
  } ${tarda}`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-coste-de-no-copiar',
  iniciar: ({ manera, mib, cambia }) => ({ manera, mib, cambia, dadas: 0 }),
  reducir: (antes) => {
    if (antes.dadas >= VUELTAS) return { estado: antes, sucesos: [{ tipo: 'acabado' }] };
    const estado = { ...antes, dadas: antes.dadas + 1 };
    return {
      estado,
      sucesos: [
        {
          tipo: 'vuelta',
          cual: antes.dadas,
          ratos: vuelta(estado, antes.dadas),
          manera: estado.manera,
          cambia: estado.cambia,
          piezas: piezas.filter((id) => haCambiado(examinar(antes, id), examinar(estado, id))),
        },
      ],
    };
  },
  siguiente: ({ dadas }) => (dadas >= VUELTAS ? null : { tipo: 'seguir' }),
  describir: (_, { dadas }) => {
    const cual = ORDINALES[dadas];
    return cual === undefined ? 'Ya ha acabado' : `Se da la ${cual} vuelta`;
  },
  narrar: (suceso) => ({ texto: narrar(suceso), ...('piezas' in suceso && { piezas: suceso.piezas }) }),
  piezas: () => piezas,
  examinar,
  invariantes: [
    {
      nombre: 'se dan entre cero y tres vueltas',
      seCumple: ({ dadas }) => Number.isInteger(dadas) && dadas >= 0 && dadas <= VUELTAS,
    },
    {
      nombre: 'copiando a mano no hay fallos de página',
      seCumple: (estado) => estado.manera !== 'copiar' || seVaEn(estado, 'fallos') === 0,
    },
  ],
};
