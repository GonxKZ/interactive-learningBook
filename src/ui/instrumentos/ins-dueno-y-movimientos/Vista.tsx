/**
 * El programa, con un carril para cada variable. El valor baja por el carril de su dueña, salta a otro cuando se mueve y
 * se acaba donde se destruye. Debajo está lo que tiene ahora cada una, y lo que ya se ha destruido, en su orden.
 */
import { useState } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { carrilesDe, cuantosCarriles } from '#dominio/instrumentos/ins-dueno-y-movimientos/carriles.ts';
import type { Celda, Renglon } from '#dominio/instrumentos/ins-dueno-y-movimientos/carriles.ts';
import type { Variable, Visto } from '#dominio/instrumentos/ins-dueno-y-movimientos/ejecutar.ts';
import { pasoActual, porQueSePara } from '#dominio/instrumentos/ins-dueno-y-movimientos/estado.ts';
import type { Estado } from '#dominio/instrumentos/ins-dueno-y-movimientos/estado.ts';
import { mesaDeLosDuenos } from '#dominio/instrumentos/ins-dueno-y-movimientos/instrumento.ts';
import { motor } from '#dominio/instrumentos/ins-dueno-y-movimientos/motor.ts';
import type { Accion, Configuracion, Suceso } from '#dominio/instrumentos/ins-dueno-y-movimientos/motor.ts';
import {
  destruidosDe,
  enCaminoDe,
  idDeLinea,
  laVariable,
  valoresDe,
} from '#dominio/instrumentos/ins-dueno-y-movimientos/piezas.ts';
import { cambiar, loQueSePone, sangrar } from '#dominio/instrumentos/ins-dueno-y-movimientos/programa.ts';
import type { QueCambio } from '#dominio/instrumentos/ins-dueno-y-movimientos/programa.ts';
import { decirElCambio } from '#dominio/instrumentos/ins-dueno-y-movimientos/textos.ts';
import { leerPrograma } from '#dominio/laboratorios/lab07/prestamos/leer.ts';
import { aTextoPlano } from '#dominio/texto/marcado.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { Mando } from '../comun/Mando.tsx';
import { letrasDe } from '../formas/comun.ts';
import type { Medidas } from '../formas/comun.ts';
import { Cede, Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeLosDuenos>;

/* — Los carriles ———————————————————————————————————————————————————————————— */

/** El valor en pocas letras, que es lo que cabe en un carril. */
function enCorto({ dice }: Visto): string {
  const suyo = dice.startsWith('"')
    ? dice.slice(1, -1)
    : dice.startsWith('[')
      ? '[…]'
      : (dice.split(' ')[0] ?? '');
  return letrasDe(suyo) <= 5 ? suyo : `${Array.from(suyo).slice(0, 4).join('')}…`;
}

const Carril = ({ celda }: { readonly celda: Celda }) => {
  const { variable, via, viene, sigue, nace, llega, sale, destruye } = celda;
  const medidas: Medidas = { '--via': via };
  return (
    <span className="duenos__carril" style={medidas} data-viene={viene} data-sigue={sigue}>
      {nace && <b>{variable.nombre}</b>}
      {destruye.map(({ orden }) => (
        <i key={orden}>✕{orden}</i>
      ))}
      {llega !== null && (
        <span className="duenos__llega" data-copia={llega.id === null ? '' : undefined}>
          {enCorto(llega)}
        </span>
      )}
      {sale && <u aria-hidden="true" />}
    </span>
  );
};

function Fila({
  texto,
  linea,
  renglon,
  marca,
  actual,
  tocada,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly texto: string;
  readonly linea: number;
  readonly renglon: Renglon | undefined;
  readonly marca: 'mal' | undefined;
  readonly actual: boolean;
  /** Es la que se puede cambiar con los botones de abajo. */
  readonly tocada: boolean;
}) {
  return (
    <div className="duenos__fila" data-antes={renglon?.deAntes === true ? '' : undefined}>
      <span
        className="duenos__linea"
        data-actual={actual ? '' : undefined}
        data-tocada={tocada ? '' : undefined}
        data-marca={marca}
        {...(texto.trim() === '' ? {} : pieza(idDeLinea(linea)))}
      >
        <i>{linea}</i>
        <code>{texto}</code>
      </span>
      <span className="duenos__vias">
        {renglon?.pasa.map(({ de, a, copia }) => {
          const medidas: Medidas = { '--de': Math.min(de, a), '--a': Math.max(de, a) };
          return (
            <i
              key={`${String(de)}/${String(a)}`}
              className="duenos__pasa"
              style={medidas}
              data-copia={copia ? '' : undefined}
              data-atras={a < de ? '' : undefined}
            />
          );
        })}
        {renglon?.celdas.map((celda) => (
          <Carril key={celda.variable.id} celda={celda} />
        ))}
        {renglon?.deNadie.map(({ orden }) => (
          <i key={orden} className="duenos__de-nadie">
            ✕{orden}
          </i>
        ))}
      </span>
    </div>
  );
}

/* — Los valores ————————————————————————————————————————————————————————————— */

/** Lo que se lee del valor, con los que tiene dentro separados para poder tocarlos. */
function trozosDe({ dice, dentro }: Visto): readonly (string | Visto)[] {
  const trozos: (string | Visto)[] = [];
  let resto = dice;
  for (const uno of dentro) {
    const donde = resto.indexOf(uno.dice);
    trozos.push(resto.slice(0, donde), uno);
    resto = resto.slice(donde + uno.dice.length);
  }
  return [...trozos, resto].filter((trozo) => trozo !== '');
}

const Valor = ({ visto, pieza }: Pick<Props, 'pieza'> & { readonly visto: Visto }) => (
  <span className="formas-caja duenos__valor" {...pieza(`valor-${String(visto.id)}`)}>
    {visto.dentro.length === 0 ? (
      <span data-valor>{visto.dice}</span>
    ) : (
      trozosDe(visto).map((trozo) =>
        typeof trozo === 'string' ? trozo : <Valor key={trozo.id} visto={trozo} pieza={pieza} />,
      )
    )}
  </span>
);

const loQueTiene = ({ tiene, estrenada }: Variable): string =>
  tiene === null ? (estrenada ? 'vacía' : 'sin valor') : tiene.dice;

/** Una casilla por cada variable que llega a haber a la vez, para que el dibujo mida siempre lo mismo. */
const vacias = (cuantas: number, hay: number): readonly number[] =>
  Array.from({ length: Math.max(0, cuantas - hay) }, (_, cual) => cual);

/** Cuántas casillas hacen falta en la escena, con una más por si se añade algo. */
function casillasDe(configuracion: Configuracion): { readonly ahora: number; readonly destruidos: number } {
  const { ejecucion } = motor.iniciar(configuracion);
  const suyas = ejecucion.pasos.map(
    ({ llamadas, hechos }) =>
      llamadas.flatMap(({ variables }) => variables).length +
      hechos.filter((hecho) => hecho.que === 'devuelve' && hecho.valor.id !== null).length,
  );
  const destruidos = ejecucion.pasos.flatMap(({ hechos }) => hechos.filter(({ que }) => que === 'destruye'));
  return { ahora: Math.max(1, ...suyas) + 1, destruidos: destruidos.length + 1 };
}

function Ahora({ estado, cuantas, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly cuantas: number }) {
  const { ejecucion, dados } = estado;
  const llamadas = ejecucion.pasos[Math.min(dados, ejecucion.pasos.length) - 1]?.llamadas ?? [];
  const deCadaUna = llamadas.flatMap(({ funcion, variables }) =>
    variables.map((variable) => ({ funcion, variable })),
  );
  const enCamino = enCaminoDe(valoresDe(estado));
  return (
    <div className="duenos__ahora">
      {deCadaUna.map(({ funcion, variable }) => (
        <span
          key={variable.id}
          className="duenos__duena"
          data-vacia={variable.tiene === null ? '' : undefined}
          {...pieza(variable.id)}
        >
          <b>{variable.nombre === '' ? 'sin nombre' : variable.nombre}</b>
          {variable.tiene === null || variable.tiene.id === null ? (
            <span data-valor>{loQueTiene(variable)}</span>
          ) : (
            <Valor visto={variable.tiene} pieza={pieza} />
          )}
          {funcion !== 'main' && <small>{funcion}</small>}
        </span>
      ))}
      {enCamino.map(({ id, visto }) => (
        <span key={id} className="duenos__duena" data-camino>
          <b aria-hidden="true">→</b>
          <Valor visto={visto} pieza={pieza} />
        </span>
      ))}
      {vacias(cuantas, deCadaUna.length + enCamino.length).map((cual) => (
        <span key={`vacia-${String(cual)}`} className="duenos__duena" aria-hidden="true" />
      ))}
    </div>
  );
}

function Destruidos({
  estado,
  cuantos,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly cuantos: number }) {
  const suyos = destruidosDe(valoresDe(estado));
  return (
    <div className="duenos__destruidos" {...pieza('destruidos')}>
      <small>Destruidos</small>
      {suyos.map(({ id, visto }, cual) => (
        <span key={id} className="duenos__destruido">
          <i>{cual + 1}.º</i>
          <Valor visto={visto} pieza={pieza} />
        </span>
      ))}
      {vacias(cuantos, suyos.length).map((cual) => (
        <span key={`vacia-${String(cual)}`} className="duenos__destruido" aria-hidden="true" />
      ))}
    </div>
  );
}

/* — Tocar una línea ————————————————————————————————————————————————————————— */

const DE_LA_LINEA: readonly QueCambio[] = ['sube', 'baja', 'quita', 'mut'];
const DE_DEBAJO: readonly QueCambio[] = ['suelta', 'mueve', 'mueve-dentro', 'asigna'];

function Cambios({
  estado: { codigo },
  linea,
  actuar,
}: Pick<Props, 'estado' | 'actuar'> & { readonly linea: number | null }) {
  if (linea === null || DE_LA_LINEA.every((que) => cambiar(codigo, { que, linea }) === null))
    return (
      <p className="duenos__cambios">
        {linea === null
          ? 'Toca una línea para moverla, quitarla o escribir otra debajo.'
          : 'Esta línea abre o cierra una función, y se queda donde está.'}
      </p>
    );
  const boton = (que: QueCambio, texto: string, dice: string) => {
    const puede = cambiar(codigo, { que, linea }) !== null;
    return (
      <Mando
        key={que}
        clase="formas-caja duenos__cambio"
        dice={aTextoPlano(dice, (id) => id)}
        marca={puede ? undefined : 'apagada'}
        haz={
          puede && actuar !== null
            ? () => {
                actuar({ tipo: 'cambia', cambio: { que, linea } });
              }
            : null
        }
      >
        {texto}
      </Mando>
    );
  };
  return (
    <div
      className="duenos__cambios"
      role="group"
      aria-label={`Cambiar la línea ${String(linea)}`}
      data-mandos=""
    >
      {DE_LA_LINEA.map((que) => boton(que, que, decirElCambio({ que, linea }, codigo)))}
      {DE_DEBAJO.map((que) => {
        const puesto = loQueSePone(codigo, { que, linea });
        if (puesto === null) return null;
        return que === 'asigna'
          ? boton(
              que,
              'otro valor',
              `Escribe otro valor para la misma variable debajo de la línea ${String(linea)}`,
            )
          : boton(que, puesto.join(' '), decirElCambio({ que, linea }, codigo));
      })}
    </div>
  );
}

/* — Todo junto —————————————————————————————————————————————————————————————— */

/** Los renglones que se ven siempre: los del programa de la escena y tres más, que es lo que ocupa un bloque nuevo. */
const renglonesDe = ({ codigo }: Configuracion): number => codigo.split('\n').length + 3;

function Vista({ estado, configuracion, paso, escena, medio, pieza, actuar }: Props) {
  const { codigo, ejecucion, dados, funciones } = estado;
  const renglones = new Map(carrilesDe(ejecucion, dados, funciones).map((uno) => [uno.linea, uno]));
  const lineas = codigo.split('\n');
  const actual = pasoActual(estado);
  const parada = dados > ejecucion.pasos.length ? porQueSePara(estado).linea : null;
  // Al quitar la nota de una línea se quedan sus cambios: en un teléfono es cuando mejor se ven.
  const [ultima, recordar] = useState(0);
  const elegida = lineas.findIndex((_, cual) => pieza(idDeLinea(cual + 1))['data-elegida'] === '') + 1;
  if (elegida !== 0 && elegida !== ultima) recordar(elegida);
  const tocada = elegida === 0 && ultima <= lineas.length ? ultima : elegida;
  const casillas = casillasDe(configuracion);
  const medidas: Medidas = {
    '--vias': cuantosCarriles(ejecucion),
    '--renglones': renglonesDe(configuracion),
  };
  return (
    <Dibujo paso={paso} mira="[data-actual]">
      <Cede minimo={6}>
        <div className="duenos" style={medidas} {...pieza('programa')}>
          {lineas.map((texto, cual) => (
            <Fila
              key={cual}
              texto={texto}
              linea={cual + 1}
              renglon={renglones.get(cual + 1)}
              actual={(parada ?? actual?.linea) === cual + 1}
              tocada={tocada === cual + 1}
              marca={parada === cual + 1 || estado.noSeLee?.linea === cual + 1 ? 'mal' : undefined}
              pieza={pieza}
            />
          ))}
        </div>
      </Cede>
      {/* Con dos historias a la vez se compara el mismo programa, y en papel no hay nada que tocar. */}
      {medio === 'pantalla' && escena !== 'tapar-y-asignar' && (
        <Cambios estado={estado} linea={tocada === 0 ? null : tocada} actuar={actuar} />
      )}
      <Ahora estado={estado} cuantas={casillas.ahora} pieza={pieza} />
      <Destruidos estado={estado} cuantos={casillas.destruidos} pieza={pieza} />
    </Dibujo>
  );
}

function viajes({
  sucesos,
  anterior,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] {
  const deUna = (desde: IdPieza | null, hacia: IdPieza | null, { dice }: Visto): readonly Viaje[] =>
    desde === null || hacia === null || desde === hacia ? [] : [{ desde, hacia, que: dice }];
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'hecho') return [];
    const { hecho } = suceso;
    if (hecho.que === 'mueve' || hecho.que === 'copia' || hecho.que === 'clona')
      return deUna(laVariable(anterior, hecho.de), laVariable(estado, hecho.a), hecho.valor);
    if (hecho.que === 'entra')
      return hecho.lleva.flatMap(({ valor, de, a }) =>
        deUna(laVariable(anterior, de), laVariable(estado, a), valor),
      );
    return hecho.que === 'destruye' ? deUna(laVariable(anterior, hecho.de), 'destruidos', hecho.valor) : [];
  });
}

export default registrarVista(mesaDeLosDuenos, {
  Vista,
  viajes,
  ajustables: ['dos-variables', 'entrar-y-salir', 'en-una-rama', 'leer-lo-que-se-fue'],
  ajustes: [
    {
      id: 'programa',
      rotulo: 'El programa',
      ayuda: 'Escribe el tuyo. Se ejecuta empezando por `main`.',
      clase: 'texto',
      renglones: 8,
      leer: ({ codigo }) => codigo,
      poner: (_, valor) => {
        const codigo = sangrar(valor.trimEnd());
        const programa = leerPrograma(codigo);
        if ('porque' in programa) return { error: `Línea ${String(programa.linea)}: ${programa.porque}.` };
        return programa.funciones.some(({ nombre }) => nombre === 'main')
          ? { codigo }
          : { error: 'Falta `fn main() { … }`, que es por donde se empieza.' };
      },
    },
  ],
  acciones: ({ dados }): readonly Accion[] => (dados === 0 ? [] : [{ tipo: 'desde-el-principio' }]),
});
