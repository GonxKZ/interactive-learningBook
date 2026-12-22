/**
 * La hoja de una mesa: los momentos de sus escenas dibujados uno debajo de otro, con el estilo del libro. Sirve
 * para medirlos en Chrome (`pruebas/navegador/vistas.navegador.ts`) y para verlos todos de un vistazo.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { crearExaminador } from '#aplicacion/laboratorio/examen.ts';
import type { IdMotor } from '#dominio/compartido/identificadores.ts';
import huecos from '#ui/estilo/huecos.css?inline';
import letra from '#ui/estilo/letra.css?inline';
import lineas from '#ui/estilo/lineas.css?inline';
import tokens from '#ui/estilo/tokens.css?inline';
import papel from '#ui/libro/papel/papel.css?inline';
import { repartir, SIN_ATENCION } from '../atributos.ts';
import banco from '../banco.css?inline';
import { hojaDe } from '../estilos.ts';
import type { VistaRegistrada } from '../vista.ts';
import { cargarVista } from '../vistas.ts';
import { elegirRepresentativos } from './elegir.ts';
import { momentosDe } from './momentos.ts';

/** Estados que se miran en cada historia para elegir entre ellos. */
const ESTADOS = 60;
/** Momentos que se dibujan. Con más, medirlos en Chrome tarda demasiado para tantas mesas. */
const DIBUJADOS = 16;

const DE_LA_HOJA = `
  body { margin: 0; background: var(--papel); color: var(--tinta); font: var(--cuerpo-prosa) / 1.6 var(--letra-prosa); }
  .hoja { box-sizing: border-box; max-inline-size: 56rem; margin-inline: auto; padding: var(--e4); }
  .hoja section { margin-block-end: var(--e7); }
  .hoja h1, .hoja h2 { font: 650 1.125rem / 1.3 var(--letra-interfaz); margin: 0 0 var(--e2); overflow-wrap: anywhere; }
  .hoja .mide-el-alto { position: absolute; visibility: hidden; inline-size: 0; block-size: var(--alto-de-dibujo); }
  @media screen { [data-medio='papel'] { display: none; } }
  @media print { [data-medio='pantalla'] { display: none; } section { break-inside: avoid; } }
`;

type Medio = 'pantalla' | 'papel';

interface MomentoDibujado {
  readonly escena: string;
  readonly lugar: string;
  readonly pantalla: string;
  readonly papel: string;
}

const sinHacerNada = (): void => undefined;

/** Los momentos en los que alguna pieza está de otra manera, cada uno con sus dos dibujos. */
function dibujar({ usar }: VistaRegistrada): readonly MomentoDibujado[] {
  return usar(({ motor, escenarios }, { Vista, acciones }) => {
    const examinador = crearExaminador(motor);
    const distintos = new Map<string, MomentoDibujado>();
    for (const escena of escenarios) {
      for (const { lugar, instante } of momentosDe(motor, escena, (de) => acciones?.(de) ?? [], ESTADOS)) {
        const { configuracion, estado, anterior, sucesos, paso, pasos } = instante;
        const piezas = examinador.todas(estado).map(({ explicacion: _, relaciones, ...pieza }) => ({
          ...pieza,
          relaciones: relaciones.map(({ tipo, hacia, enLamina, matiz }) => [tipo, hacia, enLamina, matiz]),
        }));
        const comoEsta = JSON.stringify(piezas);
        if (distintos.has(comoEsta)) continue;
        const pintar = (medio: Medio): string => {
          const manda = medio === 'pantalla' ? sinHacerNada : null;
          const propiedades = {
            ...{ configuracion, estado, anterior, sucesos, paso, pasos, medio, escena: escena.id },
            ...repartir(examinador, instante, SIN_ATENCION, medio),
            ...{ actuar: manda, irA: manda },
          };
          const identifierPrefix = `${medio}-${distintos.size}-`;
          return renderToStaticMarkup(createElement(Vista, propiedades), { identifierPrefix });
        };
        distintos.set(comoEsta, {
          escena: escena.id,
          lugar,
          pantalla: pintar('pantalla'),
          papel: pintar('papel'),
        });
      }
    }
    return [...distintos.values()];
  });
}

/** Cada dibujo va en la misma hoja desplegada en que lo pone el banco, para que tenga su mismo sitio. */
function Hoja({
  titulo,
  momentos,
}: {
  readonly titulo: string;
  readonly momentos: readonly MomentoDibujado[];
}) {
  return (
    <main className="hoja">
      <h1>{titulo}</h1>
      {momentos.map(({ escena, lugar, pantalla, papel }) => {
        const suyo = { className: 'banco__dibujo', 'data-momento': lugar, 'data-escena': escena };
        return (
          <section key={lugar}>
            <h2>{lugar}</h2>
            <div className="banco-marco" data-medio="pantalla">
              <div className="banco">
                <div className="banco__hoja">
                  <span className="mide-el-alto" />
                  <div {...suyo} dangerouslySetInnerHTML={{ __html: pantalla }} />
                </div>
              </div>
            </div>
            <div className="banco-marco" data-medio="papel">
              <div {...suyo} dangerouslySetInnerHTML={{ __html: papel }} />
            </div>
          </section>
        );
      })}
    </main>
  );
}

/** La página entera, lista para guardarla. Las letras se piden a `/fuentes/`. */
export async function hojaDeMomentos(id: IdMotor): Promise<string> {
  const registrada = await cargarVista(id);
  if (registrada === null) throw new Error(`«${id}» no tiene dibujo`);
  const todos = dibujar(registrada);
  const momentos = elegirRepresentativos(
    todos,
    DIBUJADOS,
    ({ pantalla }) => pantalla.replace(/<[^>]*>/gu, '').length,
  );
  const estilos = [tokens, letra, huecos, lineas, papel, banco, (await hojaDe(id)) ?? '', DE_LA_HOJA];
  const cuerpo = renderToStaticMarkup(<Hoja titulo={registrada.ficha.titulo} momentos={momentos} />);
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${id}</title><style>${estilos.join('\n')}</style></head><body>${cuerpo}</body></html>`;
}
