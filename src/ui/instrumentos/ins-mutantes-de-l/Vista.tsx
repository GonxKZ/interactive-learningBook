/**
 * De cada ficha del código que se puede cambiar cuelga lo que pone su mutante. Cuando una prueba lo mata se queda
 * tachado, con el número de la prueba. Lo que sigue colgando entero es lo que nadie vigila.
 */
import { useState } from 'react';
import { mesaDeMutantes } from '#dominio/instrumentos/ins-mutantes-de-l/instrumento.ts';
import { proporcion } from '#dominio/instrumentos/ins-mutantes-de-l/motor.ts';
import type { PruebaPasada } from '#dominio/instrumentos/ins-mutantes-de-l/motor.ts';
import { llamar } from '#dominio/instrumentos/ins-mutantes-de-l/mutantes.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { useSeguir } from '../comun/asomar.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import type { Medidas } from '../formas/comun.ts';
import { renglonesDe } from './codigo.ts';
import type { Trozo } from './codigo.ts';
import { viajesDe } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeMutantes>;

function Mutado({
  trozo: { texto, pegado },
  numero,
  estado: { mutantes, muertos },
  pieza,
  relacion,
}: Pick<Props, 'estado' | 'pieza' | 'relacion'> & { readonly trozo: Trozo; readonly numero: number }) {
  const prueba = muertos[numero - 1] ?? null;
  return (
    <span
      className="mutantes__uno"
      data-vivo={prueba === null}
      data-pegado={pegado}
      {...pieza(`mutantes/${numero}`)}
    >
      <code>{texto}</code>
      <i {...relacion(`mutantes/${numero}`, 'funcion')} />
      <span className="mutantes__ficha formas-caja">
        <code>{mutantes[numero - 1]?.pone}</code>
        {prueba !== null && (
          <b data-valor {...relacion(`pruebas/${prueba}`, `mutantes/${numero}`)}>
            {prueba}
          </b>
        )}
      </span>
    </span>
  );
}

function Codigo({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { funcion, mutantes, muertos } = estado;
  const [firma, ...cuerpo] = renglonesDe(funcion.fuente, mutantes);
  const vivos = muertos.filter((prueba) => prueba === null).length;
  return (
    <div className="mutantes__codigo">
      <code {...pieza('funcion')}>{firma?.grupos.flat().map(({ texto }) => texto)}</code>
      <div className="mutantes__cuerpo" {...pieza('mutantes')}>
        {cuerpo.map(({ sangria, grupos }, linea) => {
          const suya: Medidas = { '--sangria': sangria };
          return (
            <p key={linea} style={suya}>
              {grupos.map((grupo, i) => (
                <span key={i} className="mutantes__grupo">
                  {grupo.map((trozo, k) =>
                    trozo.mutante === undefined ? (
                      <code key={k}>{trozo.texto}</code>
                    ) : (
                      <Mutado
                        key={k}
                        trozo={trozo}
                        numero={trozo.mutante}
                        estado={estado}
                        pieza={pieza}
                        relacion={relacion}
                      />
                    ),
                  )}
                </span>
              ))}
              {linea === cuerpo.length - 1 && (
                <span className="mutantes__vivos">
                  <b data-valor>{vivos}</b> {vivos === 1 ? 'vivo' : 'vivos'} de {mutantes.length}
                </span>
              )}
            </p>
          );
        })}
      </div>
    </div>
  );
}

function Prueba({
  numero,
  prueba: { argumentos, esperado },
  conMutante,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly numero: number;
  readonly prueba: PruebaPasada;
  /** Lo que da el mutante que se está mirando. */
  readonly conMutante: { readonly pone: string; readonly da: string } | null;
}) {
  return (
    <span className="mutantes__prueba" {...pieza(`pruebas/${numero}`)}>
      <i>{numero}</i>
      <code>{argumentos.join(', ')} →</code>
      <b data-valor>{esperado}</b>
      {conMutante !== null && (
        <em data-distinto={conMutante.da !== esperado}>
          con <code>{conMutante.pone}</code>, {conMutante.da}
        </em>
      )}
    </span>
  );
}

function Pruebas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { funcion, mutantes, pasadas, pruebas, turno } = estado;
  const lista = useSeguir<HTMLDivElement>('[data-actual]', pasadas.length);
  const quien = (atributo: 'data-senalada' | 'data-elegida'): number =>
    mutantes.findIndex((_, lugar) => pieza(`mutantes/${lugar + 1}`)[atributo] !== undefined);
  const mirado = [quien('data-senalada'), quien('data-elegida')].find((lugar) => lugar !== -1);
  const suyo = mirado === undefined ? undefined : mutantes[mirado];
  const faltan = pruebas.slice(turno);
  const medidas: Medidas = { '--cuantas': pruebas.length };
  return (
    <div
      className="mutantes__pruebas"
      data-cortas={funcion.fuente.includes('-> Bool') ? undefined : ''}
      {...pieza('pruebas')}
    >
      <div ref={lista} className="banco__desliza" style={medidas}>
        {pasadas.map((prueba, lugar) => (
          <span key={lugar} data-actual={lugar === pasadas.length - 1 ? '' : undefined}>
            <Prueba
              numero={lugar + 1}
              prueba={prueba}
              conMutante={
                suyo === undefined
                  ? null
                  : { pone: suyo.pone, da: llamar(funcion, suyo.fuente, prueba.argumentos) }
              }
              pieza={pieza}
            />
          </span>
        ))}
        {faltan.map((argumentos, lugar) => (
          <span key={`falta-${argumentos.join()}`}>
            <span className="mutantes__prueba" data-falta="">
              <i>{pasadas.length + lugar + 1}</i>
              <code>{argumentos.join(', ')} →</code>
              <s />
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Del menor de los `Ent` al mayor. Van como texto, que con números de JavaScript se redondean. */
const EL_ENT = { min: '-9223372036854775808', max: '9223372036854775807' } as const;

function OtraPrueba({ cuantos, actuar }: { readonly cuantos: 1 | 2; readonly actuar: Props['actuar'] }) {
  const [escritos, escribir] = useState<readonly string[]>(() => Array.from({ length: cuantos }, () => ''));
  return (
    <form
      className="mutantes__otra"
      onSubmit={(evento) => {
        evento.preventDefault();
        actuar?.({ tipo: 'prueba', argumentos: escritos.map((uno) => uno.trim()) });
      }}
    >
      <fieldset disabled={actuar === null}>
        <span aria-hidden="true">Prueba con</span>
        {escritos.map((escrito, lugar) => (
          <input
            key={lugar}
            type="number"
            {...EL_ENT}
            aria-label={cuantos === 1 ? 'Prueba con este número' : `El número ${lugar + 1} de la prueba`}
            value={escrito}
            onChange={({ target }) => {
              escribir(escritos.with(lugar, target.value));
            }}
            onKeyDown={(evento) => {
              // Lo que se escribe es del campo. Ni pasa la hoja ni mueve el tiempo.
              if (evento.key !== 'Escape') evento.stopPropagation();
            }}
          />
        ))}
        <button type="submit" className="toque">
          Pásala
        </button>
      </fieldset>
    </form>
  );
}

function Vista({ estado, medio, paso, pieza, relacion, actuar }: Props) {
  const { muertos, funcion } = estado;
  return (
    <Dibujo paso={paso}>
      <Codigo estado={estado} pieza={pieza} relacion={relacion} />
      <div className="mutantes__cuantos">
        <p {...pieza('proporcion')}>
          <span>Muertos</span>
          <span aria-hidden="true">
            {muertos.map((prueba, lugar) => (
              <i key={lugar} data-muerto={prueba !== null} />
            ))}
            <s {...relacion('proporcion', 'pruebas')} />
          </span>
          <b data-valor>{proporcion(estado)} %</b>
        </p>
      </div>
      <Pruebas estado={estado} pieza={pieza} />
      {medio === 'pantalla' && <OtraPrueba cuantos={funcion.parametros} actuar={actuar} />}
    </Dibujo>
  );
}

export default registrarVista(mesaDeMutantes, { Vista, viajes: viajesDe });
