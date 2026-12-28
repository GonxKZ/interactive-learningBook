/**
 * Un edificio de direcciones. Cada piso son 512 MiB, y con la primera cifra de una dirección ya se sabe a qué planta va.
 * En cada planta solo hay luz donde vive alguien que conteste. El acceso baja por el hueco de la izquierda, sale en su
 * planta y llama justo donde cae.
 *
 * Con una palabra ya escrita, sus 32 bits se ven debajo, ampliados, y desde la ventana de los alias baja un cable a cada
 * uno.
 */
import { useState } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { enHexadecimal, leerDireccion, MAPA, regionDe } from '#dominio/cortex-m/mapa.ts';
import type { ClaseDeAcceso } from '#dominio/cortex-m/mpu.ts';
import type { Estado, Palabra } from '#dominio/instrumentos/ins-mapa-de-memoria/estado.ts';
import { mesaDelMapa } from '#dominio/instrumentos/ins-mapa-de-memoria/instrumento.ts';
import {
  BITS,
  cuantosBits,
  leer,
  TODOS,
  valorDelBit,
} from '#dominio/instrumentos/ins-mapa-de-memoria/palabras.ts';
import { idDeBit, idDePalabra } from '#dominio/instrumentos/ins-mapa-de-memoria/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { ajustes } from './ajustes.ts';
import { cifrasDe, enLaFachada, PLANTAS, sitioDelBit, trozoDe, ventanasDe } from './edificio.ts';
import type { Planta, Ventana } from './edificio.ts';
import { adondeVa, guardadaEn, LINEAS, lineasALaVista, palabrasALaVista, senales } from './reparto.ts';
import type { Como, Destino, Linea } from './reparto.ts';

type Props = PropsDeVista<typeof mesaDelMapa>;

/** En esta escena se compara qué le pasa a una palabra, y sus bits se ven. En la otra importa quién contesta. */
const CON_LOS_BITS = 'un-bit';

// — Lo que pide el programa ——————————————————————————————————————————————————————————————————————

const DIBUJOS: Readonly<Record<Como, string>> = {
  espera: '',
  va: 'M3 1.5L9.5 6 3 10.5Z',
  bien: 'M1.5 6.5L4.75 9.75 10.5 2.5',
  mal: 'M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5',
};

const Senal = ({ como }: { readonly como: Como }) => (
  <svg className="direcciones__senal" data-como={como} viewBox="0 0 12 12" aria-hidden="true">
    <path d={DIBUJOS[como]} />
  </svg>
);

const PIDE: Readonly<Record<ClaseDeAcceso, string>> = {
  leer: 'leer',
  escribir: 'escribir',
  ejecutar: 'ejecutar',
};

/** Una dirección, con la cifra que dice la planta aparte. */
const Direccion = ({ numero }: { readonly numero: number }) => {
  const cifras = enHexadecimal(numero);
  return (
    <code className="direcciones__direccion">
      <b>{cifras.slice(0, 3)}</b>
      {cifras.slice(3)}
    </code>
  );
};

const LineaDelPrograma = ({ linea }: { readonly linea: Linea }) => {
  const { pedido, como, actual, dice } = linea;
  return (
    <div className="direcciones__linea" data-como={como} data-actual={actual ? '' : undefined}>
      <Senal como={como} />
      <span className="direcciones__pide">
        {PIDE[pedido.clase]}
        {pedido.clase === 'escribir' && ` ${pedido.valor} en`}
      </span>
      <Direccion numero={pedido.direccion} />
      <span className="direcciones__dice" {...(actual && dice !== '' ? { 'data-valor': true } : {})}>
        {dice}
      </span>
    </div>
  );
};

/** Lo que pide el lector. El número lo juzga el motor, que sabe decir qué tiene de malo. */
function Peticion({ actuar }: Pick<Props, 'actuar'>) {
  const [direccion, escribirDireccion] = useState('0x40020000');
  const [valor, escribirValor] = useState('1');
  const pedir = (clase: ClaseDeAcceso): void => {
    actuar?.({
      tipo: 'pedir',
      pedido: {
        clase,
        direccion: leerDireccion(direccion) ?? Number.NaN,
        valor: clase === 'escribir' ? (leerDireccion(valor) ?? Number.NaN) : 0,
      },
    });
  };
  return (
    <form
      className="direcciones__peticion"
      onSubmit={(evento) => {
        evento.preventDefault();
        pedir('leer');
      }}
    >
      <label>
        <span>Pide tú</span>
        <input
          autoCapitalize="off"
          autoComplete="off"
          spellCheck={false}
          disabled={actuar === null}
          value={direccion}
          onChange={({ target }) => {
            escribirDireccion(target.value);
          }}
        />
      </label>
      {(['leer', 'ejecutar', 'escribir'] as const).map((clase) => (
        <button
          key={clase}
          type="button"
          disabled={actuar === null}
          onClick={() => {
            pedir(clase);
          }}
        >
          {clase}
          {clase === 'escribir' && <span className="direcciones__lo-de-siempre"> {valor}</span>}
        </button>
      ))}
      <label className="direcciones__valor">
        <span>Lo que se escribe</span>
        <input
          autoComplete="off"
          inputMode="numeric"
          disabled={actuar === null}
          value={valor}
          onChange={({ target }) => {
            escribirValor(target.value);
          }}
        />
      </label>
    </form>
  );
}

// — El edificio ——————————————————————————————————————————————————————————————————————————————————

/** Los nombres que caben en una planta. El entero está en la ficha de cada pieza. Si no caben los dos, queda el primero. */
const REGIONES: Readonly<Record<IdPieza, string>> = {
  'bus-privado': 'Bus privado',
  fabricante: 'Fabricante',
};
const VECINOS: Readonly<Record<IdPieza, readonly [string, string]>> = {
  flash: ['Flash', 'de 2 MiB'],
  'memoria-sram': ['192 KiB', 'de verdad'],
  'puerto-a': ['Puerto A', ''],
  'bloque-de-control': ['Control', ''],
};

/** Un triángulo de «en marcha» tachado: desde esa planta no se ejecuta. */
const NoSeEjecuta = () => (
  <svg className="direcciones__no-se-ejecuta" viewBox="0 0 14 12" aria-hidden="true">
    <path d="M4 2L10.5 6 4 10ZM1.5 10.5L12.5 1.5" />
  </svg>
);

/** De 0 a 1 en la fachada, a tanto por uno dentro del trozo que ocupa la región. */
const dentroDe = (region: IdPieza, x: number): number => {
  const [empieza, acaba] = trozoDe(region);
  return (x - empieza) / (acaba - empieza);
};

function VentanaDelEdificio({
  ventana,
  region,
  contesta,
  llaman,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly ventana: Ventana;
  readonly region: IdPieza;
  readonly contesta: boolean;
  readonly llaman: boolean;
}) {
  const [empieza, acaba] = ventana.sitio.map((x) => dentroDe(region, x));
  const medidas: Medidas = { '--desde': empieza ?? 0, '--hasta': acaba ?? 1 };
  const [nombre, mide] = ventana.de === null ? ['alias', 'de sus bits'] : (VECINOS[ventana.de] ?? ['', '']);
  return (
    <span
      className="direcciones__ventana"
      data-alias={ventana.de === null ? '' : undefined}
      data-contesta={contesta ? '' : undefined}
      data-llaman={llaman ? '' : undefined}
      style={medidas}
      {...(ventana.de === null ? {} : pieza(ventana.de))}
    >
      <b>{nombre}</b>
      {mide !== '' && <small>{mide}</small>}
    </span>
  );
}

/** Los alias solo se dibujan cuando se han explicado o cuando el lector ha dado con uno. */
const seVenLosAlias = ({ hechos, enCurso }: Estado, escena: string): boolean =>
  escena === CON_LOS_BITS || [enCurso, ...hechos].some((acceso) => acceso !== null && acceso.bit !== null);

function Region({
  id,
  estado,
  escena,
  destino,
  pieza,
}: Pick<Props, 'estado' | 'escena' | 'pieza'> & {
  readonly id: IdPieza;
  readonly destino: Destino | null;
}) {
  const region = MAPA.find((una) => una.id === id);
  if (region === undefined) return null;
  const { enCurso, hechos } = estado;
  const contesta = enCurso === null ? (hechos.at(-1)?.contesta ?? null) : null;
  const direccion = enCurso?.pedido.direccion ?? hechos.at(-1)?.pedido.direccion ?? null;
  const suyas = [
    ...senales(estado).map((senal) => ({ ...senal, actual: false })),
    ...(destino === null ? [] : [{ ...destino, actual: true }]),
  ].filter((senal) => senal.region === id);
  return (
    <div
      className="direcciones__region"
      data-id={id}
      data-va={destino?.region === id ? '' : undefined}
      {...pieza(id)}
    >
      <span className="direcciones__nombre">
        {REGIONES[id] ?? region.nombre}
        {!region.ejecutable && escena !== CON_LOS_BITS && <NoSeEjecuta />}
      </span>
      <span className="direcciones__fachada">
        {ventanasDe(region)
          .filter(({ de }) => de !== null || seVenLosAlias(estado, escena))
          .map((ventana) => (
            <VentanaDelEdificio
              key={ventana.desde}
              ventana={ventana}
              region={id}
              contesta={ventana.de !== null && ventana.de === contesta}
              llaman={direccion !== null && direccion >= ventana.desde && direccion <= ventana.hasta}
              pieza={pieza}
            />
          ))}
        {suyas.map(({ x, como, actual }) => {
          const medidas: Medidas = { '--x': dentroDe(id, x) };
          return (
            <span
              key={`${como} ${x} ${actual ? 'ahora' : 'antes'}`}
              className="direcciones__llamada"
              data-actual={actual ? '' : undefined}
              data-como={como}
              style={medidas}
            >
              <Senal como={como} />
            </span>
          );
        })}
      </span>
    </div>
  );
}

function PlantaDelEdificio({
  planta,
  fila,
  ...props
}: Pick<Props, 'estado' | 'escena' | 'pieza'> & {
  readonly planta: Planta;
  readonly fila: number;
  readonly destino: Destino | null;
}) {
  const medidas: Medidas = { '--planta': fila };
  const va = props.destino !== null && planta.regiones.includes(props.destino.region);
  return (
    <div
      className="direcciones__planta"
      data-doble={planta.pisos > 1 ? '' : undefined}
      data-va={va ? '' : undefined}
      style={medidas}
    >
      <code className="direcciones__cota">
        <b>{cifrasDe(planta)}</b>
        <span>0000000</span>
      </code>
      {planta.regiones.map((id) => (
        <Region key={id} id={id} {...props} />
      ))}
    </div>
  );
}

// — El camino —————————————————————————————————————————————————————————————————————————————————————

const plantaDe = (region: IdPieza): number => PLANTAS.findIndex(({ regiones }) => regiones.includes(region));

/** Baja por el hueco desde la línea del programa hasta su planta y sale por el pasillo hasta donde llama. */
function Camino({
  destino,
  linea,
  relacion,
}: Pick<Props, 'relacion'> & { readonly destino: Destino; readonly linea: number }) {
  const medidas: Medidas = {
    '--linea': linea,
    '--planta': plantaDe(destino.region),
    '--x': destino.x,
  };
  return (
    <div className="direcciones__camino" style={medidas}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0V100H100" {...(destino.bit === null ? relacion('acceso', destino.hacia) : {})} />
      </svg>
    </div>
  );
}

// — Las palabras ———————————————————————————————————————————————————————————————————————————————————

const loQueVale = (palabra: Palabra): string => {
  if (palabra.conocidos === TODOS) return enHexadecimal(palabra.valor);
  const cuantos = cuantosBits(palabra.conocidos);
  return cuantos === 1 ? '1 bit' : `${cuantos} bits`;
};

function PalabrasEscritas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const palabras = palabrasALaVista(estado);
  const tocada = estado.enCurso === null ? estado.hechos.at(-1)?.palabra : undefined;
  return (
    <div className="direcciones__escritas">
      <span className="direcciones__rotulo">
        {palabras.length === 0 ? 'Todavía no hay nada escrito' : 'Lo que ya se sabe'}
      </span>
      {palabras.map((palabra) => (
        <span
          key={palabra.direccion}
          className="direcciones__escrita"
          data-tocada={palabra.direccion === tocada ? '' : undefined}
          {...pieza(idDePalabra(palabra.direccion))}
        >
          <Direccion numero={palabra.direccion} />
          <b data-valor>{loQueVale(palabra)}</b>
        </span>
      ))}
    </div>
  );
}

function Bit({
  palabra,
  antes,
  bit,
  elegido,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly palabra: Palabra;
  readonly antes: Palabra | undefined;
  readonly bit: number;
  readonly elegido: boolean;
}) {
  const valor = leer(palabra, bit);
  const anterior = antes === undefined ? valor : leer(antes, bit);
  const { fila, columna } = sitioDelBit(bit);
  const medidas: Medidas = { '--f': fila, '--c': columna };
  return (
    <span
      className="direcciones__bit"
      data-puesto={valor === 1 ? '' : undefined}
      data-cambia={valor === anterior ? undefined : valor === 1 ? 'enciende' : 'apaga'}
      data-elegido={elegido ? '' : undefined}
      style={medidas}
      {...pieza(idDeBit(palabra.direccion, bit))}
    >
      <i>{bit}</i>
      <b data-valor>{valor ?? '?'}</b>
    </span>
  );
}

/** La palabra ampliada, con un cajón por bit. */
function Ampliada({
  palabra,
  destino,
  anterior,
  pieza,
}: Pick<Props, 'anterior' | 'pieza'> & { readonly palabra: Palabra; readonly destino: Destino | null }) {
  const { direccion } = palabra;
  const antes = anterior?.palabras.find((una) => una.direccion === direccion);
  const id = idDePalabra(direccion);
  return (
    <div className="direcciones__palabra" data-entera={destino?.hacia === id ? '' : undefined} {...pieza(id)}>
      <span className="direcciones__titulo">
        <Direccion numero={direccion} /> <b data-valor>{enHexadecimal(palabra.valor)}</b>
      </span>
      {BITS.map((bit) => (
        <Bit
          key={bit}
          palabra={palabra}
          antes={antes}
          bit={bit}
          elegido={destino?.hacia === idDeBit(direccion, bit)}
          pieza={pieza}
        />
      ))}
    </div>
  );
}

/** El trozo de la SRAM que se ve ampliado debajo. */
function Lupa({ palabra }: { readonly palabra: Palabra }) {
  const region = regionDe(palabra.direccion);
  const medidas: Medidas = { '--planta': plantaDe(region.id), '--x': enLaFachada(region, palabra.direccion) };
  return <div className="direcciones__lupa" style={medidas} />;
}

/** El cable de los alias. Está siempre; al usar uno se enciende y llega a su bit. */
function Cable({ destino, relacion }: Pick<Props, 'relacion'> & { readonly destino: Destino | null }) {
  const bit = destino?.bit ?? null;
  const comun: Medidas = { '--planta': plantaDe('sram') };
  if (destino === null || bit === null) return <div className="direcciones__cable" style={comun} />;
  const { fila, columna } = sitioDelBit(bit);
  const medidas: Medidas = { ...comun, '--f': fila, '--c': columna };
  const aLaDerecha = columna === 7;
  return (
    <div
      className="direcciones__cable"
      data-encendido=""
      data-hacia={aLaDerecha ? 'derecha' : 'izquierda'}
      style={medidas}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={aLaDerecha ? 'M0 0V100H100' : 'M100 0V100H0'} {...relacion('acceso', destino.hacia)} />
      </svg>
    </div>
  );
}

// — El dibujo —————————————————————————————————————————————————————————————————————————————————————

function Vista(props: Props) {
  const { estado, configuracion, escena, paso, medio, pieza, relacion, actuar } = props;
  const conLosBits = escena === CON_LOS_BITS;
  const lineas = lineasALaVista(estado);
  const destino = adondeVa(estado);
  const [palabra] = estado.palabras;
  const medidas: Medidas = { '--lineas': Math.min(LINEAS, configuracion.accesos.length) };
  return (
    <Dibujo paso={paso} mira="[data-actual]">
      <div className="direcciones" data-con-los-bits={conLosBits ? '' : undefined} style={medidas}>
        <div className="direcciones__programa" {...pieza('acceso')}>
          {lineas.map((linea) => (
            <LineaDelPrograma key={linea.lugar} linea={linea} />
          ))}
        </div>
        {!conLosBits && medio === 'pantalla' && <Peticion actuar={actuar} />}
        {PLANTAS.map((planta, fila) => (
          <PlantaDelEdificio
            key={planta.regiones.join()}
            planta={planta}
            fila={fila}
            estado={estado}
            escena={escena}
            destino={destino}
            pieza={pieza}
          />
        ))}
        {conLosBits && palabra !== undefined ? (
          <>
            <Lupa palabra={palabra} />
            <Ampliada palabra={palabra} destino={destino} anterior={props.anterior} pieza={pieza} />
            <Cable destino={destino} relacion={relacion} />
          </>
        ) : (
          <PalabrasEscritas estado={estado} pieza={pieza} />
        )}
        {destino !== null && (
          <Camino
            destino={conLosBits ? destino : { ...destino, bit: null }}
            linea={lineas.findIndex(({ actual }) => actual)}
            relacion={relacion}
          />
        )}
      </div>
    </Dibujo>
  );
}

// — Lo que viaja ———————————————————————————————————————————————————————————————————————————————————

function viajes({
  sucesos,
  estado,
}: {
  readonly sucesos: Props['sucesos'];
  readonly estado: Estado;
}): readonly Viaje[] {
  const hacia = adondeVa(estado)?.hacia;
  if (hacia === undefined) return [];
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo === 'cae') {
      return [{ desde: 'acceso', hacia, que: enHexadecimal(suceso.pedido.direccion) }];
    }
    if (suceso.tipo === 'es-un-alias') return [{ desde: 'acceso', hacia, que: `bit ${suceso.bit}` }];
    if (suceso.tipo !== 'acaba') return [];
    const { pedido, fallo, bit, leido } = suceso.resultado;
    if (fallo !== null) return [{ desde: hacia, hacia: 'acceso', que: 'fallo' }];
    if (pedido.clase === 'escribir') {
      return [
        { desde: 'acceso', hacia, que: String(bit === null ? pedido.valor : valorDelBit(pedido.valor, 0)) },
      ];
    }
    const vuelve = pedido.clase === 'ejecutar' ? 'instrucción' : leido === null ? '?' : String(leido);
    return [{ desde: hacia, hacia: 'acceso', que: vuelve }];
  });
}

export default registrarVista(mesaDelMapa, {
  Vista,
  viajes,
  ajustes,
  ajustables: [CON_LOS_BITS],
  guardadaEn,
});
