/**
 * El programa y, a su lado, la pila con los enlaces. Un enlace abierto está a la altura de la ranura que mira y la señala
 * con una flecha. Cuando se cierra suelta la flecha, y el valor va dentro.
 */
import { Fragment } from 'react';
import type { CSSProperties } from 'react';
import { colocar, funcionesDentro } from '#dominio/instrumentos/ins-captura-de-entorno/colocar.ts';
import {
  enUso,
  filasDe,
  programaDe,
  quienEs,
} from '#dominio/instrumentos/ins-captura-de-entorno/ejecucion.ts';
import type { Estado, Fila } from '#dominio/instrumentos/ins-captura-de-entorno/ejecucion.ts';
import { mesaDeLaCaptura } from '#dominio/instrumentos/ins-captura-de-entorno/instrumento.ts';
import { idDeEnlace, idDeMarco, idDeRanura } from '#dominio/instrumentos/ins-captura-de-entorno/piezas.ts';
import { deEnlace, leer } from '#dominio/instrumentos/ins-captura-de-entorno/textos.ts';
import { mostrarValor } from '#dominio/lenguaje-l/index.ts';
import type { ProgramaPreparado, Valor } from '#dominio/lenguaje-l/index.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { useSeguir } from '../comun/asomar.ts';

type Props = PropsDeVista<typeof mesaDeLaCaptura>;
type ConPrograma = Pick<Props, 'estado' | 'pieza'> & { readonly preparado: ProgramaPreparado };
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);
const con = (medidas: Medidas): Medidas => medidas;
const lineaDe = (preparado: ProgramaPreparado, valor: Valor): readonly number[] =>
  typeof valor === 'object' && valor?.clase === 'clausura' ? [quienEs(preparado, valor.funcion).linea] : [];
const lineasDe = (preparado: ProgramaPreparado, valor: Valor): readonly number[] =>
  [valor, ...funcionesDentro(preparado, valor).map((campo) => campo.valor)].flatMap((uno) =>
    lineaDe(preparado, uno),
  );

/* — El programa ————————————————————————————————————————————————————————— */

/** Un renglón que no cabe se parte, pero nunca por la mitad de una flecha. */
const codigo = (texto: string) =>
  texto.split(/(->)/u).map((trozo, lugar) => (trozo === '->' ? <span key={lugar}>{trozo}</span> : trozo));

function Programa({ estado, pieza, preparado }: ConPrograma) {
  const filas = filasDe(estado);
  const vivas = new Set(filas.flatMap(({ valor }) => lineasDe(preparado, valor)));
  // Al tocar algo que lleva una función se ve en qué línea está escrita.
  const miradas = new Set(
    filas.flatMap(({ ranura, marco, clase, valor }) => {
      const suya = pieza(clase === 'funcion' ? idDeMarco(marco) : idDeRanura(ranura));
      return suya['data-senalada'] === undefined && suya['data-elegida'] === undefined
        ? []
        : lineasDe(preparado, valor);
    }),
  );
  return (
    <div className="captura__programa banco__desliza">
      <div {...pieza('linea')}>
        {preparado.comprobado.texto
          .trimEnd()
          .split('\n')
          .map((texto, lugar) => (
            <span
              key={lugar}
              className="captura__linea"
              data-actual={si(estado.linea === lugar + 1)}
              data-viva={si(vivas.has(lugar + 1))}
              data-mirada={si(miradas.has(lugar + 1))}
            >
              <i>{lugar + 1}</i>
              <code>{codigo(texto)}</code>
            </span>
          ))}
      </div>
    </div>
  );
}

/* — La pila ————————————————————————————————————————————————————————————— */

/** Los enlaces que lleva una función, cada uno con su número en redondo. */
function Chapas({ enlaces }: { readonly enlaces: readonly number[] }) {
  return [...new Set(enlaces)].map((enlace) => (
    <i key={enlace} className="captura__chapa">
      {deEnlace(enlace)}
    </i>
  ));
}

/** De una función sin nombre se ve la línea en la que está escrita, con el mismo número en cuadro que en el programa. */
function Contenido({
  preparado,
  valor,
  principal,
}: Pick<ConPrograma, 'preparado'> & { readonly valor: Valor; readonly principal: boolean }) {
  const marca = principal ? { 'data-valor': '' } : {};
  if (typeof valor !== 'object' || valor === null) return <b {...marca}>{mostrarValor(valor)}</b>;
  if (valor.clase !== 'clausura')
    return <b {...marca}>{valor.clase === 'estructura' ? valor.nombre : mostrarValor(valor)}</b>;
  const { nombre, linea } = quienEs(preparado, valor.funcion);
  return (
    <b {...marca}>
      {nombre === '' ? 'fn ' : nombre}
      {nombre === '' && <i className="captura__de-linea">{linea}</i>}
    </b>
  );
}
const enlacesDe = (valor: Valor): readonly number[] =>
  typeof valor === 'object' && valor?.clase === 'clausura' ? valor.celdas : [];

function Ranura({
  estado,
  pieza,
  preparado,
  fila: { ranura, nombre, valor },
}: ConPrograma & { readonly fila: Fila }) {
  const mirada = estado.ejecucion.nucleo.celdas.some(
    (celda) => celda.clase === 'abierta' && celda.lugar === ranura,
  );
  return (
    <span className="captura__ranura" data-mirada={si(mirada)} {...pieza(idDeRanura(ranura))}>
      <small>{ranura}</small>
      <code>{nombre}</code>
      <span>
        <Contenido preparado={preparado} valor={valor} principal />
        <Chapas enlaces={enlacesDe(valor)} />
      </span>
      {funcionesDentro(preparado, valor).map((campo) => (
        <Fragment key={campo.nombre}>
          <code className="captura__campo">.{campo.nombre}</code>
          <span>
            <Contenido preparado={preparado} valor={campo.valor} principal={false} />
            <Chapas enlaces={enlacesDe(campo.valor)} />
          </span>
        </Fragment>
      ))}
    </span>
  );
}

function Pila({ estado, pieza, preparado }: ConPrograma) {
  const { marcos } = estado.ejecucion.nucleo;
  const filas = filasDe(estado);
  return (
    <div className="captura__pila" {...pieza('pila')}>
      {marcos
        .map(({ funcion, capturas }, marco) => {
          const { nombre, linea } = quienEs(preparado, funcion);
          return (
            <div
              key={marco}
              className="captura__marco"
              data-en-marcha={si(marco === marcos.length - 1)}
              {...pieza(idDeMarco(marco))}
            >
              {filas
                .filter((fila) => fila.marco === marco && fila.clase !== 'funcion')
                .toReversed()
                .map((fila) => (
                  <Ranura key={fila.ranura} estado={estado} pieza={pieza} preparado={preparado} fila={fila} />
                ))}
              <span className="captura__quien">
                {nombre === '' ? 'fn ' : nombre}
                {nombre === '' && <i className="captura__de-linea">{linea}</i>}
                <Chapas enlaces={capturas} />
              </span>
            </div>
          );
        })
        .toReversed()}
      <span className="captura__rotulo">la pila</span>
    </div>
  );
}

/* — Los enlaces ————————————————————————————————————————————————————————— */

function Enlaces({ estado, pieza, preparado }: ConPrograma) {
  const { enlaces } = colocar(estado);
  const usados = enUso(estado);
  return (
    <div className="captura__enlaces" {...pieza('enlaces')}>
      {estado.ejecucion.nucleo.celdas.map((celda, enlace) => (
        <span
          key={enlace}
          className="captura__enlace"
          data-clase={celda.clase}
          data-suelto={si(!usados.has(enlace))}
          style={con({ '--renglon': enlaces[enlace] ?? 0 })}
          {...pieza(idDeEnlace(enlace))}
        >
          <i className="captura__chapa">{deEnlace(enlace)}</i>
          <code>{estado.nombres[enlace]}</code>
          <span className="captura__ventana">
            {celda.clase === 'cerrada' ? (
              <Contenido preparado={preparado} valor={celda.valor} principal />
            ) : (
              <small>mira la {celda.lugar}</small>
            )}
          </span>
        </span>
      ))}
      <span className="captura__rotulo">los enlaces</span>
    </div>
  );
}

/* — Todo junto —————————————————————————————————————————————————————————— */

function Vista({ estado, anterior, paso, pieza }: Props) {
  const dibujo = useSeguir<HTMLDivElement>('[data-actual], .captura__marco', paso);
  const preparado = programaDe(estado);
  const comun = { estado, pieza, preparado };
  const { salida } = estado.ejecucion.nucleo;
  const yaEstaban = anterior === null ? salida.length : anterior.ejecucion.nucleo.salida.length;
  return (
    <div ref={dibujo} className="captura banco__desliza">
      <Programa {...comun} />
      <div
        className="captura__memoria banco__desliza"
        style={con({ '--renglones': colocar(estado).renglones })}
      >
        <Pila {...comun} />
        <Enlaces {...comun} />
      </div>
      <div className="captura__escrito" {...pieza('escrito')}>
        <span className="captura__rotulo">escrito</span>
        {salida.map((texto, lugar) => (
          <samp key={lugar} data-nueva={si(lugar >= yaEstaban)}>
            {texto === '' ? '\u00a0' : texto}
          </samp>
        ))}
      </div>
    </div>
  );
}

/** El valor que se muda de la pila a su enlace, y el que cambia una función por el enlace que lleva. */
export const viajes = ({
  anterior,
  estado,
}: {
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] => {
  const { celdas, pila } = estado.ejecucion.nucleo;
  const { celdas: deAntes, pila: pilaDeAntes, marcos } = anterior.ejecucion.nucleo;
  const quienCambia = idDeMarco(marcos.length - 1);
  return celdas.flatMap((celda, enlace): readonly Viaje[] => {
    const antes = deAntes[enlace];
    if (antes === undefined) return [];
    if (celda.clase === 'cerrada') {
      const que = mostrarValor(celda.valor);
      if (antes.clase === 'abierta')
        return [{ desde: idDeRanura(antes.lugar), hacia: idDeEnlace(enlace), que }];
      return antes.valor === celda.valor ? [] : [{ desde: quienCambia, hacia: idDeEnlace(enlace), que }];
    }
    const ahora = pila[celda.lugar] ?? null;
    const deOtro = celda.lugar < (marcos.at(-1)?.base ?? 0);
    return deOtro && ahora !== (pilaDeAntes[celda.lugar] ?? null)
      ? [{ desde: quienCambia, hacia: idDeRanura(celda.lugar), que: mostrarValor(ahora) }]
      : [];
  });
};

export default registrarVista(mesaDeLaCaptura, {
  Vista,
  viajes,
  ajustables: ['contador'],
  ajustes: [
    {
      clase: 'texto',
      id: 'programa',
      rotulo: 'El programa, en L',
      ayuda: 'Empieza por `principal`. Una función sin nombre se escribe `fn() { … }`.',
      renglones: 14,
      leer: ({ fuente }) => fuente,
      poner: (_, fuente) => leer(fuente),
    },
  ],
});
