/**
 * La memoria en filas de ocho bytes y, a su lado, el byte de sombra de cada fila. Debajo, la cuenta que lleva del acceso
 * a su sombra, y el sello con lo que se decide. Los bytes que toca el acceso van marcados en su sitio, así que se ve si
 * se salen antes de hacer la cuenta.
 */
import { Fragment } from 'react';
import type { CSSProperties } from 'react';
import { mesaDeLaSombra } from '#dominio/instrumentos/ins-calcular-la-sombra/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-calcular-la-sombra/instrumento.ts';
import {
  idDeGrano,
  idDeSombra,
  nombreDeBloque,
} from '#dominio/instrumentos/ins-calcular-la-sombra/piezas.ts';
import {
  GRANO,
  TAMANOS_DE_ACCESO,
  esNegativo,
  llegaHasta,
  valorDeSombra,
} from '#dominio/instrumentos/ins-calcular-la-sombra/sombra.ts';
import type {
  Acceso,
  Montaje,
  TamanoDeAcceso,
  Vida,
} from '#dominio/instrumentos/ins-calcular-la-sombra/sombra.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import {
  DESDE_COMO_MUCHO,
  bloquesPara,
  bytesDe,
  casillasDe,
  filasDe,
  loQueSeVe,
  primeroQueToca,
  sinPlegar,
  sitioPara,
  sombrasDeFila,
} from './filas.ts';
import type { Fila, TramoVisto, Visto } from './filas.ts';

type Props = PropsDeVista<typeof mesaDeLaSombra>;
type Con = Pick<Props, 'estado' | 'pieza'>;
type ConVisto = Con & { readonly visto: Visto };
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);
const enHexadecimal = (valor: number): string => valor.toString(16).padStart(2, '0');
const cuantosBytes = (cuantos: number): string => (cuantos === 1 ? '1 byte' : `${cuantos} bytes`);

/** «a», «a+8», «a−16»: a qué distancia queda del principio del bloque del que salió el puntero. */
const desdeA = (posicion: number): string =>
  posicion === 0 ? 'a' : `a${posicion < 0 ? '−' : '+'}${Math.abs(posicion)}`;

// — La memoria ————————————————————————————————————————————————————————————————

/** El bloque del que salió el puntero, según lo que haya sido de él. */
const DE_A = {
  vivo: { rotulo: 'a', de: 'a' },
  'en-cuarentena': { rotulo: 'a, liberado', de: 'a-liberado' },
  'entregado-a-otro': { rotulo: 'a, ya de otro', de: 'otro' },
} as const satisfies Readonly<Record<Vida, { readonly rotulo: string; readonly de: string }>>;

const comoEsta = (
  { vida }: Montaje,
  bloque: number | null,
): { readonly rotulo: string; readonly de: string } =>
  bloque === null
    ? { rotulo: 'zona roja', de: 'nadie' }
    : bloque === 0
      ? DE_A[vida]
      : { rotulo: nombreDeBloque(bloque), de: 'otro' };

function Grano({
  estado,
  pieza,
  grano,
  bloque,
  primera,
}: Con & {
  readonly grano: number;
  readonly bloque: number | null;
  /** Lleva el nombre del bloque la primera fila que se ve de él. */
  readonly primera: boolean;
}) {
  const { montaje, acceso } = estado;
  const casillas = casillasDe(montaje, acceso, grano);
  // El nombre se aparta de los bytes que se tocan.
  const alFinal = casillas.slice(0, GRANO / 2).some(({ tocada }) => tocada);
  return (
    <div className="zona-roja__fila" {...pieza(idDeGrano(montaje, grano))}>
      <i>{desdeA(grano * GRANO)}</i>
      <span className="zona-roja__bytes">
        {casillas.map(({ posicion, bloque: suyo, tocada }) => (
          <span key={posicion} data-de={comoEsta(montaje, suyo).de} data-tocada={si(tocada)} />
        ))}
        {primera && <b data-al-final={si(alFinal)}>{comoEsta(montaje, bloque).rotulo}</b>}
      </span>
    </div>
  );
}

function Pliegue({
  montaje,
  fila,
  bloque,
  primera,
}: {
  readonly montaje: Montaje;
  readonly fila: Fila;
  readonly bloque: number | null;
  readonly primera: boolean;
}) {
  const [desde = 0] = fila.granos;
  const { rotulo, de } = comoEsta(montaje, bloque);
  return (
    <div className="zona-roja__fila" data-plegada="">
      <i>{desdeA(desde * GRANO)}</i>
      <span className="zona-roja__bytes" data-de={de}>
        <b>
          {cuantosBytes(bytesDe(montaje, fila, bloque))} {primera ? `de ${rotulo}` : 'más'}
        </b>
      </span>
    </div>
  );
}

function Tramo({ estado, pieza, tramo: { id, bloque, filas } }: Con & { readonly tramo: TramoVisto }) {
  return (
    <div {...pieza(id)}>
      {filas.map((fila, lugar) =>
        fila.plegada ? (
          <Pliegue
            key={fila.granos[0]}
            montaje={estado.montaje}
            fila={fila}
            bloque={bloque}
            primera={lugar === 0}
          />
        ) : (
          fila.granos.map((grano) => (
            <Grano
              key={grano}
              estado={estado}
              pieza={pieza}
              grano={grano}
              bloque={bloque}
              primera={lugar === 0}
            />
          ))
        ),
      )}
    </div>
  );
}

/** Aquí hay más memoria, y no se dibuja. */
const Sigue = () => <span className="zona-roja__sigue" />;

function Memoria({ estado, pieza, visto: { tramos, sigue } }: ConVisto) {
  return (
    <div className="zona-roja__memoria" {...pieza('memoria')}>
      <p>memoria</p>
      {tramos.map((tramo) => (
        <Fragment key={tramo.id}>
          {tramo.salta && <Sigue />}
          <Tramo estado={estado} pieza={pieza} tramo={tramo} />
        </Fragment>
      ))}
      {sigue && <Sigue />}
    </div>
  );
}

// — La sombra —————————————————————————————————————————————————————————————————

function ByteDeSombra({
  estado: { montaje, acceso, calculado },
  pieza,
  relacion,
  fila,
}: Con & Pick<Props, 'relacion'> & { readonly fila: Fila }) {
  const [grano = 0] = fila.granos;
  if (fila.plegada) {
    return (
      <span className="zona-roja__byte" data-plegada="">
        {sombrasDeFila(montaje, fila).map(enHexadecimal).join('…')}
      </span>
    );
  }
  const valor = valorDeSombra(montaje, grano * GRANO);
  const id = idDeSombra(montaje, grano);
  const mirado = grano === primeroQueToca(acceso);
  return (
    <span
      className="zona-roja__byte"
      data-prohibe={si(esNegativo(valor))}
      data-encontrada={si(mirado && calculado.sombra !== null)}
      data-leida={si(mirado && calculado.valor !== null)}
      {...pieza(id)}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0 100 30V70L0 100Z" {...relacion(id, idDeGrano(montaje, grano))} />
      </svg>
      <b data-valor>{enHexadecimal(valor)}</b>
    </span>
  );
}

function Sombra({ estado, pieza, relacion, visto: { tramos, sigue } }: ConVisto & Pick<Props, 'relacion'>) {
  return (
    <div className="zona-roja__sombra" {...pieza('sombra')}>
      <p>sombra</p>
      {tramos.map(({ id, filas, salta }) => (
        <Fragment key={id}>
          {salta && <Sigue />}
          {filas.map((fila) => (
            <ByteDeSombra
              key={fila.granos[0]}
              estado={estado}
              pieza={pieza}
              relacion={relacion}
              fila={fila}
            />
          ))}
        </Fragment>
      ))}
      {sigue && <Sigue />}
    </div>
  );
}

// — La cuenta —————————————————————————————————————————————————————————————————

const CUENTA = [
  ['cuenta/direccion', 'dirección'],
  ['cuenta/entre-ocho', 'entre ocho'],
  ['cuenta/sombra', '+ 0x7fff8000'],
] as const;

function Cuenta({ estado, pieza }: Con) {
  return (
    <div className="zona-roja__cuenta" {...pieza('cuenta')}>
      {CUENTA.map(([id, rotulo]) => {
        const valor = mesaDeLaSombra.motor.examinar(estado, id)?.valor.replaceAll('`', '') ?? '';
        const falta = estado.calculado.sombra === null && id !== 'cuenta/direccion';
        return (
          <span key={id} {...pieza(id)}>
            <span>{rotulo}</span>
            <b data-valor>{falta ? '…' : valor}</b>
          </span>
        );
      })}
    </div>
  );
}

function Pregunta({ estado: { acceso, calculado } }: Pick<Props, 'estado'>) {
  const { valor } = calculado;
  if (valor === null) return null;
  if (valor === 0) return <span>00: valen los ocho</span>;
  if (esNegativo(valor)) return <span>{enHexadecimal(valor)}: no vale ninguno</span>;
  return (
    <span>
      llega al {llegaHasta(acceso)} y valen {valor}
    </span>
  );
}

function Veredicto({ estado, pieza }: Con) {
  const valor = mesaDeLaSombra.motor.examinar(estado, 'veredicto')?.valor ?? '';
  const [dice = '', acierta] = valor.split(', ');
  const { avisa } = estado.calculado;
  return (
    <div
      className="zona-roja__veredicto"
      data-dice={avisa === null ? undefined : avisa ? 'avisa' : 'deja'}
      data-falla={si(acierta === 'y se equivoca')}
      {...pieza('veredicto')}
    >
      <Pregunta estado={estado} />
      <b data-valor>{dice}</b>
      <i>{acierta}</i>
    </div>
  );
}

// — Todo junto ————————————————————————————————————————————————————————————————

function Vista({ estado, pieza, relacion }: Props) {
  const { montaje, acceso } = estado;
  const visto = loQueSeVe(montaje, acceso);
  const { sueltas, saltos } = sitioPara(montaje);
  const reparto: Medidas = {
    '--filas': filasDe(visto).length,
    '--sueltas': sinPlegar(visto),
    '--sueltas-como-mucho': sueltas,
    '--saltos': visto.tramos.filter(({ salta }) => salta).length + Number(visto.sigue),
    '--saltos-como-mucho': saltos,
  };
  return (
    <div className="zona-roja__hoja banco__desliza">
      <div className="zona-roja" style={reparto}>
        <p className="zona-roja__acceso" {...pieza('acceso')}>
          <span>toca {cuantosBytes(acceso.tamano)} desde</span> <b>{desdeA(acceso.desde)}</b>
        </p>
        <div className="zona-roja__mapa">
          <Memoria estado={estado} pieza={pieza} visto={visto} />
          <Sombra estado={estado} pieza={pieza} relacion={relacion} visto={visto} />
        </div>
        <Cuenta estado={estado} pieza={pieza} />
        <Veredicto estado={estado} pieza={pieza} />
      </div>
    </div>
  );
}

// — Lo que se puede cambiar —————————————————————————————————————————————————————————

const VIDAS = {
  vivo: 'sigue vivo',
  'en-cuarentena': 'está liberado, en cuarentena',
  'entregado-a-otro': 'se liberó y ya es de otro',
} as const satisfies Readonly<Record<Vida, string>>;
const esVida = (valor: string): valor is Vida => valor in VIDAS;
const tamanoDe = (valor: string): TamanoDeAcceso =>
  TAMANOS_DE_ACCESO.find((tamano) => String(tamano) === valor) ?? 1;

/** Con lo que ha cambiado el lector, y con bloques hasta donde llega el acceso. */
function con(
  { montaje, acceso }: Configuracion,
  cambio: { readonly montaje?: Partial<Montaje>; readonly acceso?: Partial<Acceso> },
): Configuracion {
  const nuevo = { ...montaje, ...cambio.montaje };
  const suyo = { ...acceso, ...cambio.acceso };
  return { montaje: { ...nuevo, bloques: bloquesPara(nuevo.bytes, suyo.desde) }, acceso: suyo };
}

export default registrarVista(mesaDeLaSombra, {
  Vista,
  /** Los grupos plegados se leen en la ficha de su bloque, y los que quedan lejos, en la de la memoria. */
  guardadaEn: (id, estado) => {
    const { montaje, acceso } = estado;
    const { tramos } = loQueSeVe(montaje, acceso);
    const padre = mesaDeLaSombra.motor.examinar(estado, id)?.padre ?? null;
    if (padre === 'memoria') return tramos.some((tramo) => tramo.id === id) ? null : padre;
    const sueltos = tramos.flatMap(({ filas }) =>
      filas.flatMap(({ plegada, granos }) => (plegada ? [] : granos)),
    );
    const seVe = sueltos.some((grano) =>
      [idDeGrano(montaje, grano), idDeSombra(montaje, grano)].includes(id),
    );
    return seVe || !/^(?:grano-|sombra\/)/u.test(id) ? null : padre;
  },
  viajes: ({ sucesos, anterior, estado }) => {
    const { montaje, acceso, calculado } = estado;
    const suSombra = idDeSombra(montaje, primeroQueToca(acceso));
    if (sucesos.length === 0) return [];
    if (anterior.calculado.sombra === null && calculado.sombra !== null) {
      return [{ desde: 'acceso', hacia: 'cuenta/sombra', que: desdeA(acceso.desde) }];
    }
    if (anterior.calculado.valor === null && calculado.valor !== null) {
      return [{ desde: suSombra, hacia: 'veredicto', que: enHexadecimal(calculado.valor) }];
    }
    return [];
  },
  ajustes: [
    {
      clase: 'numero',
      id: 'bytes',
      rotulo: 'Bytes que se piden en cada malloc',
      minimo: 1,
      maximo: 128,
      leer: ({ montaje }) => montaje.bytes,
      poner: (configuracion, bytes): Configuracion => con(configuracion, { montaje: { bytes } }),
    },
    {
      clase: 'numero',
      id: 'desde',
      rotulo: 'Por dónde empieza el acceso, contando desde a',
      minimo: -16,
      maximo: DESDE_COMO_MUCHO,
      escribir: desdeA,
      leer: ({ acceso }) => acceso.desde,
      poner: (configuracion, desde): Configuracion => con(configuracion, { acceso: { desde } }),
    },
    {
      clase: 'elegir',
      id: 'tamano',
      rotulo: 'Cuántos bytes toca',
      opciones: TAMANOS_DE_ACCESO.map((tamano) => ({ valor: String(tamano), rotulo: cuantosBytes(tamano) })),
      leer: ({ acceso }) => String(acceso.tamano),
      poner: (configuracion, valor): Configuracion =>
        con(configuracion, { acceso: { tamano: tamanoDe(valor) } }),
    },
    {
      clase: 'elegir',
      id: 'vida',
      rotulo: 'El bloque a',
      opciones: Object.entries(VIDAS).map(([valor, rotulo]) => ({ valor, rotulo })),
      leer: ({ montaje }) => montaje.vida,
      poner: (configuracion, valor): Configuracion =>
        esVida(valor) ? con(configuracion, { montaje: { vida: valor } }) : configuracion,
    },
  ],
});
