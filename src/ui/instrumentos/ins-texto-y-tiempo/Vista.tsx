/**
 * El visor de texto y tiempo. El programa está impreso a la izquierda y cada línea tiene a su derecha una fila de
 * tiempo: por ellas baja y sube la ejecución, y a la altura de cada declaración crecen las barras de sus objetos.
 *
 * Todo se coloca con filas y porcentajes, sin medir nada, y lo que crece lo hace con `--paso`, el punto exacto de la
 * historia. Así se dibuja igual al construir el sitio, en papel y con el dedo a medio camino entre dos pasos.
 */
import { Fragment } from 'react';
import type { CSSProperties } from 'react';
import { DIAGNOSTICOS } from '#dominio/instrumentos/ins-texto-y-tiempo/diagnosticos.ts';
import { mesaDeTextoYTiempo } from '#dominio/instrumentos/ins-texto-y-tiempo/instrumento.ts';
import type { Maquina } from '#dominio/instrumentos/ins-texto-y-tiempo/maquina.ts';
import { lineaActual, repartoDe } from '#dominio/instrumentos/ins-texto-y-tiempo/piezas.ts';
import { BYTES } from '#dominio/instrumentos/ins-texto-y-tiempo/programas.ts';
import {
  piezaDeLinea,
  piezaDeLlamada,
  piezaDeNombre,
  piezaDeObjeto,
  piezaDeSalida,
  piezaDeUso,
} from '#dominio/instrumentos/ins-texto-y-tiempo/rotulos.ts';
import { lineasVivas } from '#dominio/instrumentos/ins-texto-y-tiempo/texto.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { Marcado } from '../../texto/Marcado.tsx';
import { useSeguir } from '../comun/asomar.ts';
import { ajustes } from './ajustes.ts';
import { disponer } from './geometria.ts';
import type { Barra, Fila, Flecha, Franja, Trozo } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDeTextoYTiempo>;
type Repartir = Pick<Props, 'pieza'>;

/** Números que la hoja de estilos convierte en sitios: `{ a: 3 }` es `--a: 3`. */
const con = (numeros: Readonly<Record<string, number>>, resto: CSSProperties = {}): CSSProperties => ({
  ...resto,
  ...Object.fromEntries(Object.entries(numeros).map(([nombre, numero]) => [`--${nombre}`, numero])),
});

/** De un carril a otro, los dos incluidos. La primera fila es la de los ejes. */
const enFilas = (desde: number, hasta: number): CSSProperties => ({ gridRow: `${desde + 1} / ${hasta + 2}` });
const largoDe = ({ desde, hasta }: Trozo): number => hasta - desde;
const marca = (puesta: boolean): '' | undefined => (puesta ? '' : undefined);

/** Lo alta que es cada fila la dice la hoja de estilos según lo que lleva. */
const altosDe = ({ clase, conBarra, carriles }: Fila): readonly string[] =>
  Array.from({ length: carriles }, (_, lugar) =>
    lugar > 0 ? 'var(--fila-extra)' : `var(--fila-${conBarra ? 'con-barra' : clase})`,
  );

/** El navegador parte un renglón por el guion de `->`, y ahí no hay dos cosas. */
const sinPartirFlechas = (texto: string) =>
  texto.split(/(->)/u).map((trozo, lugar) =>
    trozo === '->' ? (
      <span key={lugar} className="tyt__junto">
        {trozo}
      </span>
    ) : (
      trozo
    ),
  );

function Linea({ fila, maquina, pieza }: Repartir & { readonly fila: Fila; readonly maquina: Maquina }) {
  const { numero, fragmentos, clase, conBarra, carril } = fila;
  const { resoluciones, errores } = maquina.analisis;
  const espera = maquina.marcos.some(({ lineaDeLlamada }) => lineaDeLlamada === numero);
  const [primero, ...resto] = fragmentos;
  const sangria = primero === undefined ? 0 : (/^ */u.exec(primero.texto)?.[0].length ?? 0);
  const trozos = primero === undefined ? [] : [{ ...primero, texto: primero.texto.slice(sangria) }, ...resto];
  return (
    <p
      className="tyt__linea"
      data-clase={clase}
      data-con-barra={marca(conBarra)}
      data-ahora={marca(lineaActual(maquina) === numero)}
      data-espera={marca(espera)}
      data-error={marca(errores.some(({ linea }) => linea === numero))}
      style={con({ sangria: sangria / 4 }, enFilas(carril, carril))}
      {...(clase === 'viva' ? pieza(piezaDeLinea(numero)) : {})}
    >
      <span className="tyt__numero" data-numero={numero} />
      <code>
        <span className="tyt__renglon">
          {trozos.map(({ texto, clase: suya, ocurrencia }, lugar) => (
            <span
              key={lugar}
              data-clase={suya}
              {...(ocurrencia !== undefined && ocurrencia in resoluciones
                ? pieza(piezaDeUso(ocurrencia))
                : {})}
            >
              {sinPartirFlechas(texto)}
            </span>
          ))}
        </span>
      </code>
    </p>
  );
}

function Ambito({ franja, pieza }: Repartir & { readonly franja: Franja }) {
  const { declaracion, columna, desde, hasta, huecos } = franja;
  const id = piezaDeNombre(declaracion.id);
  return (
    <>
      <span className="tyt__ambito" style={con({ columna }, enFilas(desde, hasta))} {...pieza(id)}>
        <span data-corto={marca(declaracion.nombre.length === 1)}>{declaracion.nombre}</span>
      </span>
      {huecos.map((suyo, lugar) => (
        <span
          key={suyo.desde}
          className="tyt__hueco"
          style={con({ columna }, enFilas(suyo.desde, suyo.hasta))}
          {...pieza(`${id}/hueco-${lugar + 1}`)}
        />
      ))}
    </>
  );
}

/** Dentro de una barra, un trozo de su tiempo: de dónde sale y cuánto dura, en columnas. */
const dentroDe = (barra: Barra, trozo: Trozo, cifras = 0): CSSProperties =>
  con({ d: trozo.desde - barra.sitio.desde, en: trozo.desde, dura: largoDe(trozo), cifras });

const FLECHA = '→';
/**
 * Un número recién escrito no se corta: sigue por el futuro, que está vacío. Lo que mide un bloque también está en la
 * memoria de abajo, y de un puntero ya sale su flecha; los dos esperan a que su barra sea bastante larga.
 */
const seEscribeEntero = (texto: string): boolean => texto !== FLECHA && !texto.endsWith(' B');

function Objeto({ barra, pieza }: Repartir & { readonly barra: Barra }) {
  const { objeto, carril, sitio, abierta, vida, perdida, valores } = barra;
  return (
    <span
      className="tyt__barra"
      data-abierta={marca(abierta)}
      data-dentro={marca(objeto.dentroDe !== null)}
      data-auditoria={
        objeto.dentroDe === null
          ? undefined
          : 'permite-solape: un objeto construido en el sitio de otro se dibuja dentro de él'
      }
      style={con({ a: sitio.desde, w: largoDe(sitio) }, enFilas(carril, carril))}
      {...pieza(piezaDeObjeto(objeto.id))}
    >
      <span className="tyt__sitio" style={dentroDe(barra, sitio)} />
      {vida !== null && <span className="tyt__vida" style={dentroDe(barra, vida)} />}
      {perdida !== null && <span className="tyt__perdida" style={dentroDe(barra, perdida)} />}
      {valores.map((valor) => (
        <Fragment key={valor.desde}>
          <span
            className="tyt__valor"
            data-ultimo={marca(valor.ultimo && seEscribeEntero(valor.texto))}
            data-flecha={marca(valor.texto === FLECHA)}
            // Un constructor escribe en el sitio antes de que el objeto empiece a vivir.
            data-en-vida={marca(vida !== null && valor.desde >= vida.desde)}
            style={dentroDe(barra, valor, valor.texto.length)}
          >
            {valor.texto !== '' && <b data-valor={marca(valor.ultimo)}>{valor.texto}</b>}
          </span>{' '}
        </Fragment>
      ))}
    </span>
  );
}

function Puntero({
  flecha,
  pieza,
  relacion,
}: Pick<Props, 'pieza' | 'relacion'> & { readonly flecha: Flecha }) {
  const { objeto, destino, desde, hasta, colgante, orden } = flecha;
  const id = `${piezaDeObjeto(objeto)}/flecha`;
  return (
    <span
      className="tyt__flecha"
      data-auditoria="permite-solape: su caja está vacía, y lo que se dibuja es solo el trazo de tres lados"
      data-sube={marca(hasta < desde)}
      data-colgante={marca(colgante)}
      // Del pie de una fila al pie de la otra: así da igual lo alta que sea cada una.
      style={con({ orden }, enFilas(Math.min(desde, hasta) + 1, Math.max(desde, hasta)))}
      {...relacion(id, piezaDeObjeto(destino))}
      {...pieza(id)}
    />
  );
}

/** Lo que va imprimiendo el programa, o lo que dicen los compiladores si no hay programa que ejecutar. */
function Salida({
  maquina,
  anterior,
  salida,
  pieza,
}: Repartir & {
  readonly maquina: Maquina;
  readonly anterior: Maquina | null;
  readonly salida: readonly { readonly texto: string; readonly impresa: boolean }[];
}) {
  const { errores } = maquina.analisis;
  const [diagnostico] = errores.flatMap(({ regla }) => DIAGNOSTICOS[regla] ?? []);
  if (diagnostico !== undefined)
    return (
      <div className="tyt__diagnostico banco__desliza">
        <p>
          <strong>No compila.</strong> <Marcado texto={diagnostico.enClaro} />
        </p>
        <dl>
          <dt>GCC</dt>
          <dd>{diagnostico.gcc}</dd>
          <dt>Clang</dt>
          <dd>{diagnostico.clang}</dd>
        </dl>
      </div>
    );
  // Lo que ya estaba en la salida no se vuelve a escribir en cada paso.
  const yaImpreso = anterior?.salida.length ?? 0;
  return (
    <p className="tyt__salida" {...pieza('salida')}>
      <span className="tyt__salida-rotulo" aria-hidden="true">
        {salida.length === 0 ? 'no imprime nada' : 'imprime'}
      </span>
      {salida.map(({ texto, impresa }, lugar) =>
        impresa ? (
          <span key={lugar} {...pieza(piezaDeSalida(lugar + 1))}>
            <b style={con({ en: lugar >= yaImpreso ? maquina.paso : 0 })}>{texto}</b>
          </span>
        ) : (
          <span key={lugar} data-falta="" aria-hidden="true">
            <b>{texto}</b>
          </span>
        ),
      )}
    </p>
  );
}

const CABEN = Object.values(BYTES).reduce((total, bytes) => total + bytes, 0);

/** El nombre del bloque: el del array o el del puntero que lo guarda. */
function rotuloDeBloque({ objetos, analisis }: Maquina, id: number): string {
  const duenno = objetos.find(
    (objeto) =>
      objeto.id === id || objeto.valores.some(({ valor }) => valor?.clase === 'puntero' && valor.a === id),
  );
  return analisis.declaraciones.find((una) => una.id === duenno?.declaracion)?.nombre ?? '';
}

/** La memoria de la que salen los bloques, de izquierda a derecha. */
function Memoria({
  maquina,
  anterior,
  pieza,
}: Repartir & { readonly maquina: Maquina; readonly anterior: Maquina | null }) {
  const { trozos, marca: hastaDonde, huecos } = repartoDe(maquina);
  const siguen = new Set(trozos.map(({ objeto }) => objeto));
  const devueltos = anterior === null ? [] : repartoDe(anterior).trozos;
  return (
    <div className="tyt__memoria" style={con({ caben: CABEN })} {...pieza('memoria')}>
      {huecos.map(({ desde, bytes }) => (
        <span
          key={desde}
          className="tyt__libre"
          style={con({ desde, bytes })}
          {...pieza(`memoria/hueco-${desde}`)}
        />
      ))}
      {/* Lo que se acaba de devolver se borra a lo largo del paso, y no de golpe. */}
      {devueltos
        .filter(({ objeto }) => !siguen.has(objeto))
        .map(({ objeto, desde, bytes }) => (
          <span
            key={objeto}
            className="tyt__trozo tyt__trozo--devuelto"
            aria-hidden="true"
            style={con({ desde, bytes, en: maquina.paso })}
          />
        ))}
      {trozos.map(({ objeto, desde, bytes }) => (
        <span
          key={objeto}
          className="tyt__trozo"
          style={con({ desde, bytes })}
          {...pieza(`memoria/trozo-${objeto}`)}
        >
          <i>{rotuloDeBloque(maquina, objeto)}</i> {bytes} B
        </span>
      ))}
      <span
        className="tyt__marca"
        data-al-final={marca(hastaDonde > CABEN * 0.75)}
        style={con({ desde: hastaDonde })}
        {...pieza('memoria/marca')}
      >
        marca
      </span>
    </div>
  );
}

/** Los números del eje del tiempo: de cinco en cinco, o todos si son pocos. */
const numerosHasta = (pasos: number): readonly number[] =>
  Array.from({ length: pasos + 1 }, (_, paso) => paso).filter((paso) => pasos <= 8 || paso % 5 === 0);

/** Con renglones de más caracteres, en una página no queda sitio para el tiempo a su derecha. */
const CABE_AL_LADO = 36;
/** Con más filas, en un teléfono hay que apretarlas. */
const CABE_EN_UN_TELEFONO = 16;

function Vista({ estado, anterior, configuracion, paso, pasos, pieza, relacion }: Props) {
  const { maquina } = estado;
  // Un programa que no cabe entero se desliza en su hoja, y siempre se ve la línea por la que va.
  const antesDeEmpezar = paso === 0 && lineaActual(maquina) === null;
  const hoja = useSeguir<HTMLDivElement>(antesDeEmpezar ? '.tyt__linea' : '.tyt__sigue', paso);
  const plano = disponer(maquina);
  const enCurso = plano.filas.find(({ numero }) => numero === lineaActual(maquina));
  const fin = maquina.final?.clase ?? '';
  return (
    <div
      className="tyt"
      data-clase={configuracion.clase}
      data-largo={marca(plano.largo > CABE_AL_LADO)}
      data-alto={marca(plano.carriles > CABE_EN_UN_TELEFONO)}
      data-final={fin}
      style={con({ columnas: Math.max(pasos, maquina.paso) + 1, franjas: plano.columnasDeFranjas })}
    >
      <div ref={hoja} className="tyt__hoja banco__desliza">
        <div
          className="tyt__plano"
          data-auditoria="permite-blanco-pequeno: cada pieza mide lo que mide su renglón, y todas se recorren con el teclado; permite-blancos-juntos: son palabras de un mismo renglón; permite-tapado: un renglón se toca en lo que lleva escrito, una flecha en su trazo y una llamada en lo que dejan libre sus renglones y sus barras; permite-fuera-de-caja: el último valor sigue por el futuro, que está vacío"
          style={{
            gridTemplateRows: ['var(--fila-de-ejes)', ...plano.filas.flatMap(altosDe)].join(' '),
          }}
          {...pieza('texto')}
        >
          <span className="tyt__eje" aria-hidden="true">
            texto ↓
          </span>
          <span className="tyt__regla" aria-hidden="true">
            <i>tiempo →</i>
            {numerosHasta(pasos).map((paso) => (
              <span key={paso} style={con({ a: paso })}>
                {paso}
              </span>
            ))}
          </span>
          <span className="tyt__futuro" />
          {/* En una capa aparte: si una se mueve, el banco la pone por encima de lo quieto, y son el fondo. */}
          <span
            className="tyt__fondo"
            data-auditoria="permite-solape: lo que pasa durante una llamada se dibuja dentro de ella"
          >
            {plano.regiones.map(({ llamada, desde, hasta, tiempo }) => (
              <span
                key={llamada}
                className="tyt__llamada"
                style={con({ a: tiempo.desde, w: largoDe(tiempo) }, enFilas(desde, hasta))}
                {...pieza(piezaDeLlamada(llamada))}
              />
            ))}
          </span>
          {plano.filas
            .filter(({ clase }) => clase !== 'vacia')
            .map((fila) => (
              <Linea key={fila.numero} fila={fila} maquina={maquina} pieza={pieza} />
            ))}
          {enCurso !== undefined && (
            <span
              className="tyt__sigue"
              aria-hidden="true"
              style={enFilas(enCurso.carril, enCurso.carril + enCurso.carriles - 1)}
            />
          )}
          {plano.franjas.map((franja) => (
            <Ambito key={franja.declaracion.id} franja={franja} pieza={pieza} />
          ))}
          {plano.tramos.map(({ paso, carril, antes }) => (
            <Fragment key={paso}>
              {antes !== null && antes !== carril && (
                <span
                  className="tyt__salto"
                  aria-hidden="true"
                  data-sube={marca(carril < antes)}
                  style={con({ a: paso }, enFilas(Math.min(antes, carril) + 1, Math.max(antes, carril)))}
                />
              )}
              <span
                className="tyt__tramo"
                aria-hidden="true"
                style={con({ a: paso }, enFilas(carril, carril))}
              />
            </Fragment>
          ))}
          {plano.barras.map((barra) => (
            <Objeto key={barra.objeto.id} barra={barra} pieza={pieza} />
          ))}
          <span className="tyt__ahora" aria-hidden="true" />
          {plano.flechas.map((flecha) => (
            <Puntero key={flecha.objeto} flecha={flecha} pieza={pieza} relacion={relacion} />
          ))}
        </div>
      </div>
      {configuracion.clase === 'parentesis' ? (
        <Memoria maquina={maquina} anterior={anterior?.maquina ?? null} pieza={pieza} />
      ) : (
        <Salida maquina={maquina} anterior={anterior?.maquina ?? null} salida={plano.salida} pieza={pieza} />
      )}
    </div>
  );
}

/** Lo que se ve viajar: el número, o una flecha si lo que se copia es una dirección. */
const enCorto = (valor: string): string => (/^-?\d+$/u.test(valor) ? valor : '→');

export default registrarVista(mesaDeTextoYTiempo, {
  Vista,
  ajustes,
  ajustables: ['parentesis', 'libre'],
  altoFijo: true,
  viajes: ({ sucesos, anterior, estado: { maquina } }) => {
    const [aqui, antes] = [lineaActual(maquina), lineaActual(anterior.maquina)];
    const vuelta = maquina.llamadas.findLast(({ hasta }) => hasta === maquina.paso)?.lineaDeLlamada ?? null;
    // Si la línea la acaba de escribir quien lee, antes no estaba, y de ella no puede salir nada volando.
    const estaban = lineasVivas(anterior.maquina.analisis.texto);
    const llevar = (desde: number | null, hacia: string | undefined, que: string): readonly Viaje[] =>
      desde === null || !estaban.has(desde) || hacia === undefined
        ? []
        : [{ desde: piezaDeLinea(desde), hacia, que }];
    return sucesos.flatMap((suceso) => {
      const objetos = suceso.piezas.filter((id) => id.startsWith('objeto-'));
      if (suceso.tipo === 'guarda') return llevar(aqui, objetos[0], enCorto(suceso.valor));
      if (suceso.tipo === 'imprime') return llevar(aqui, piezaDeSalida(maquina.salida.length), suceso.texto);
      if (suceso.tipo === 'empieza')
        return suceso.recibe.flatMap(([, valor], lugar) => llevar(antes, objetos[lugar], enCorto(valor)));
      if (suceso.tipo === 'vuelve' && suceso.valor !== null && vuelta !== null)
        return llevar(aqui, piezaDeLinea(vuelta), enCorto(suceso.valor));
      return [];
    });
  },
});
