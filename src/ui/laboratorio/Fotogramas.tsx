/**
 * Los momentos de una escena que se imprimen en papel y se ven sin JavaScript: el mismo dibujo, quieto, con
 * lo que ha ocurrido escrito debajo. Se pintan al construir el sitio y no llevan código.
 */
import { crearExaminador } from '#aplicacion/laboratorio/examen.ts';
import { crearReproductor, instantes, momentoDe } from '#aplicacion/laboratorio/reproductor.ts';
import type { Reproduccion } from '#aplicacion/laboratorio/reproductor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { Aspa } from '../libro/papel/Casilla.tsx';
import { Marcado } from '../texto/Marcado.tsx';
import type { RespuestaDeEscena } from './Apuesta.tsx';
import { repartir, SIN_ATENCION } from './atributos.ts';
import { enElPaso } from './Lienzos.tsx';
import { hastaElHorizonte, resultadoDeApuesta, rotuloDePaso, SIN_EMPEZAR } from './textos.ts';
import type { Dibujo, VistaRegistrada } from './vista.ts';

function DeEscena<Configuracion, Estado, Accion, Suceso>({
  mesa,
  dibujo: { Vista },
  escena: id,
  respuesta,
}: {
  readonly mesa: Mesa<Configuracion, Estado, Accion, Suceso>;
  readonly dibujo: Dibujo<Configuracion, Estado, Accion, Suceso>;
  readonly escena: string;
  readonly respuesta: RespuestaDeEscena | null;
}) {
  const { motor } = mesa;
  const examinador = crearExaminador(motor);
  const reproductor = crearReproductor(mesa, Infinity);
  const inicio = reproductor.abrir(id, { apuesta: 'pasada' });
  const { escena } = inicio;
  const rotulos = escena.comparar?.rotulos;
  /** Los fotogramas son pasos de la historia de la escena; la otra se ve en ese mismo momento. */
  const enPaso = (paso: number): Reproduccion<Configuracion, Estado, Accion, Suceso> => {
    const marca = inicio.marcas.findLastIndex(([suyo]) => suyo === paso);
    return reproductor.ordenar(inicio, { tipo: 'ir', marca });
  };
  const { prediccion } = escena;
  return (
    <div className="banco-fotogramas">
      <p className="banco__titulo">
        <Marcado texto={escena.titulo} />
      </p>
      {prediccion !== undefined && (
        <>
          <p className="banco-apuesta__pregunta">
            <Marcado texto={prediccion.pregunta} />
          </p>
          {prediccion.hastaElHorizonte === true && <p>{hastaElHorizonte(escena.horizonte)}</p>}
          <ul className="banco-apuesta__opciones">
            {prediccion.opciones.map((opcion) => (
              <li key={opcion} className="casilla">
                <Aspa />
                <span>
                  <Marcado texto={opcion} />
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <ol className="banco-fotogramas__lista">
        {escena.fotogramas.map((paso) => {
          const reproduccion = enPaso(paso);
          return (
            <li key={paso} className="banco-fotograma">
              <p className="banco__paso">
                {rotuloDePaso(paso, inicio.pistas[0]?.pasos.length ?? 0, momentoDe(motor, reproduccion))}
              </p>
              <div className="banco__historias" data-dos={rotulos === undefined ? undefined : ''}>
                {instantes(reproduccion).map((instante, cual) => {
                  const { pieza, relacion } = repartir(examinador, instante, SIN_ATENCION, 'papel');
                  return (
                    <div key={cual} className="banco__historia">
                      {rotulos !== undefined && (
                        <p className="banco__rotulo">
                          <Marcado texto={rotulos[cual] ?? ''} />
                        </p>
                      )}
                      <div className="banco__dibujo" style={enElPaso(instante.paso)}>
                        <Vista
                          estado={instante.estado}
                          configuracion={instante.configuracion}
                          sucesos={instante.sucesos}
                          anterior={instante.anterior}
                          escena={escena.id}
                          paso={instante.paso}
                          pasos={instante.pasos}
                          medio="papel"
                          pieza={pieza}
                          relacion={relacion}
                          actuar={null}
                          irA={null}
                        />
                      </div>
                      <p>
                        <Marcado
                          texto={
                            instante.dado === null
                              ? SIN_EMPEZAR
                              : instante.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ')
                          }
                        />
                      </p>
                    </div>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
      {prediccion !== undefined && respuesta !== null && (
        <p>
          <strong>
            <Marcado texto={resultadoDeApuesta(prediccion.opciones, 'pasada', respuesta.opcion)} />
          </strong>{' '}
          <Marcado texto={respuesta.explicacion} />
        </p>
      )}
    </div>
  );
}

export function Fotogramas({
  registrada,
  escena,
  respuesta,
}: {
  readonly registrada: VistaRegistrada;
  readonly escena: string;
  readonly respuesta: RespuestaDeEscena | null;
}) {
  return registrada.usar((mesa, dibujo) => (
    <DeEscena mesa={mesa} dibujo={dibujo} escena={escena} respuesta={respuesta} />
  ));
}
