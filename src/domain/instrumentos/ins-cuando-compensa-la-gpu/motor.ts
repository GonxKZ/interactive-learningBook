/** Una transformada detrás de otra, en la CPU y en la GPU a la vez. En cada paso se hace una más y se ve cuál va por delante. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';
import { acabaAntes, LADOS, mudanza, operaciones, tarda, una } from './cuentas.ts';
import type { Encargo, Lado } from './cuentas.ts';

export type Configuracion = Encargo;

export interface Estado extends Encargo {
  readonly hechas: number;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso =
  | {
      readonly tipo: 'otra';
      readonly van: number;
      readonly tardan: Readonly<Record<Lado, number>>;
      readonly mudanzas: Readonly<Record<Lado, number>>;
      readonly primero: Lado;
      /** Quién iba por delante antes de esta. */
      readonly antes: Lado | null;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'acabado' };

const conTresCifras = escritor({ maximumSignificantDigits: 3 });
export const enTiempo = (ms: number): string => {
  if (ms >= 999.5) return `${conTresCifras(ms / 1000)} s`;
  return ms >= 0.9995 ? `${conTresCifras(ms)} ms` : `${conTresCifras(ms * 1000)} µs`;
};
const conDosCifras = escritor({ maximumSignificantDigits: 2 });
/** «Unas 10 000 operaciones» y «unos 2000 millones de operaciones», sin más cifras de las que importan. */
const enOperaciones = (cuantas: number): string =>
  cuantas >= 1e6
    ? `unos ${conDosCifras(cuantas / 1e6)} millones de operaciones`
    : `unas ${conDosCifras(cuantas)} operaciones`;

export const LA: Readonly<Record<Lado, string>> = { cpu: 'la CPU', gpu: 'la GPU' };
export const idDeCarril = (lado: Lado): IdPieza => `en-la-${lado}`;
export const lleva = (estado: Estado, lado: Lado): number => tarda(lado, estado, estado.hechas);
export const primero = (estado: Estado): Lado | null =>
  estado.hechas === 0 ? null : acabaAntes(estado, estado.hechas);
/** Quién tiene que mover los datos. */
export const quienMueve = ({ datos }: Encargo): Lado => (datos === 'cpu' ? 'gpu' : 'cpu');

const piezas: readonly IdPieza[] = [...LADOS.map(idDeCarril), 'van', 'mudanza', 'primero'];

function decirCarril(estado: Estado, lado: Lado): Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'> {
  const cada = enTiempo(una(lado, estado));
  const mueve = mudanza(lado, estado);
  const cuesta =
    lado === 'cpu'
      ? `Cada transformada son ${enOperaciones(operaciones(estado.puntos))} y tarda ${cada}.`
      : `Cada transformada tarda ${cada}, medidos.`;
  return {
    nombre: lado === 'cpu' ? 'En la CPU' : 'En la GPU',
    valor: estado.hechas === 0 ? 'nada todavía' : enTiempo(lleva(estado, lado)),
    explicacion: `${cuesta} ${
      mueve === 0
        ? 'Los datos ya están aquí.'
        : `Los datos están en el otro lado, y llevarlos y traerlos son ${enTiempo(mueve)} más, una sola vez.`
    }`,
  };
}

function decir(estado: Estado, id: IdPieza): Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'> | null {
  const lado = LADOS.find((cual) => idDeCarril(cual) === id);
  if (lado !== undefined) return decirCarril(estado, lado);
  const delante = primero(estado);
  const mueve = quienMueve(estado);
  switch (id) {
    case 'van':
      return {
        nombre: 'Transformadas seguidas',
        valor: `${String(estado.hechas)} de ${String(estado.veces)}`,
        explicacion: 'Una detrás de otra, sin sacar los datos de donde se calcula.',
      };
    case 'mudanza':
      return {
        nombre: 'Mover los datos',
        valor: estado.hechas === 0 ? 'nada todavía' : enTiempo(mudanza(mueve, estado)),
        explicacion: `Son ${numeroEscrito(8 * estado.puntos)} bytes de ida y otros tantos de vuelta. El viaje lo paga ${LA[mueve]}, que no los tiene.`,
      };
    case 'primero':
      return {
        nombre: 'Acaba antes',
        valor:
          delante === null
            ? 'por ver'
            : `${LA[delante]}, por ${enTiempo(Math.abs(lleva(estado, 'cpu') - lleva(estado, 'gpu')))}`,
        explicacion: 'Si se parara ahora, con el resultado donde estaban los datos.',
      };
    default:
      return null;
  }
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const dicho = decir(estado, id);
  return dicho === null ? null : { id, padre: null, partes: [], relaciones: [], ...dicho };
}

function narrar(suceso: Suceso): string {
  if (suceso.tipo === 'acabado') return 'Ya no quedan más.';
  const { van, tardan, mudanzas, primero: delante, antes } = suceso;
  const mueve = LADOS.find((lado) => mudanzas[lado] > 0);
  const llevan = `La CPU lleva ${enTiempo(tardan.cpu)} y la GPU, ${enTiempo(tardan.gpu)}.`;
  if (van === 1)
    return `Ya está la primera. ${llevan}${
      mueve === undefined
        ? ''
        : ` De los de ${LA[mueve]}, ${enTiempo(mudanzas[mueve])} son de mover los datos.`
    } Va por delante ${LA[delante]}.`;
  return `Van ${String(van)}. ${llevan} ${antes === delante ? 'Sigue' : 'Se pone'} por delante ${LA[delante]}.`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-cuando-compensa-la-gpu',
  iniciar: ({ puntos, veces, datos, deprisa }) => ({ puntos, veces, datos, deprisa, hechas: 0 }),
  reducir: (antes) => {
    if (antes.hechas >= antes.veces) return { estado: antes, sucesos: [{ tipo: 'acabado' }] };
    const estado = { ...antes, hechas: antes.hechas + 1 };
    return {
      estado,
      sucesos: [
        {
          tipo: 'otra',
          van: estado.hechas,
          tardan: { cpu: lleva(estado, 'cpu'), gpu: lleva(estado, 'gpu') },
          mudanzas: { cpu: mudanza('cpu', estado), gpu: mudanza('gpu', estado) },
          primero: acabaAntes(estado, estado.hechas),
          antes: primero(antes),
          piezas: piezas.filter((id) => haCambiado(examinar(antes, id), examinar(estado, id))),
        },
      ],
    };
  },
  siguiente: ({ hechas, veces }) => (hechas >= veces ? null : { tipo: 'seguir' }),
  describir: (_, { hechas, veces }) => {
    if (hechas >= veces) return 'Ya ha acabado';
    return hechas === 0 ? 'Se hace la primera' : 'Se hace otra';
  },
  narrar: (suceso) => ({ texto: narrar(suceso), ...('piezas' in suceso && { piezas: suceso.piezas }) }),
  piezas: () => piezas,
  examinar,
  invariantes: [
    {
      nombre: 'no se hacen más de las que se han pedido',
      seCumple: ({ hechas, veces }) => Number.isInteger(hechas) && hechas >= 0 && hechas <= veces,
    },
    {
      nombre: 'los datos los mueve uno solo de los dos',
      seCumple: (estado) => LADOS.filter((lado) => mudanza(lado, estado) > 0).length === 1,
    },
  ],
};
