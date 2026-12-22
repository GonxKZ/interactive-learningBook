/**
 * Los datos del mapa llegan por la red. Se comprueba que encajan con el catálogo antes de usarlos: si no, el
 * mapa se queda con lo que dibujó la construcción.
 */
import { esIdHito, VOLUMENES } from '#dominio/compartido/identificadores.ts';
import type { NumeroDeVolumen } from '#dominio/compartido/identificadores.ts';
import type { CatalogoCompacto } from '../catalogo.ts';
import { esEntero, esLugarEntre, esObjeto, esTexto, listaDe } from '../leer-json.ts';
import type { CapituloDelMapa, CarpetaDelMapa, DatosDelMapa, Pareja } from './datos.ts';
import type { Momento, Respuesta, Sucesion } from './respuestas.ts';

const esVolumen = (valor: unknown): valor is NumeroDeVolumen => VOLUMENES.some((numero) => numero === valor);

const esCarpeta = (valor: unknown): valor is CarpetaDelMapa =>
  esObjeto(valor) && esVolumen(valor['volumen']) && esEntero(valor['capa']);

export function leerDatosDelMapa(valor: unknown, catalogo: CatalogoCompacto): DatosDelMapa | null {
  if (!esObjeto(valor)) return null;
  const esObra = esLugarEntre(catalogo.obras.ids.length);
  const sonObras = (uno: unknown): uno is readonly number[] => listaDe(uno, esObra) !== null;
  const esPareja = (uno: unknown): uno is Pareja => sonObras(uno) && uno.length === 2;
  const esCapitulo = (uno: unknown): uno is CapituloDelMapa =>
    esObjeto(uno) &&
    esTexto(uno['numero']) &&
    esTexto(uno['titulo']) &&
    typeof uno['escrito'] === 'boolean' &&
    sonObras(uno['fuentes']);
  const esMomento = (uno: unknown): uno is Momento =>
    esObjeto(uno) &&
    esTexto(uno['id']) &&
    esIdHito(uno['id']) &&
    esEntero(uno['anio']) &&
    esTexto(uno['titulo']) &&
    esTexto(uno['asunto']) &&
    sonObras(uno['obras']) &&
    (uno['capitulo'] === null || esTexto(uno['capitulo']));

  const carpetas = listaDe(valor['carpetas'], esCarpeta);
  const capitulos = listaDe(valor['capitulos'], esCapitulo);
  const momentos = listaDe(valor['momentos'], esMomento);
  const antes = listaDe(valor['antes'], esPareja);
  const relacionadas = listaDe(valor['relacionadas'], esPareja);
  if (
    carpetas === null ||
    capitulos === null ||
    momentos === null ||
    antes === null ||
    relacionadas === null ||
    carpetas.length !== catalogo.opciones.carpeta.length ||
    capitulos.length !== catalogo.opciones.capitulo.length
  ) {
    return null;
  }
  const esMomentoDeLaLista = esLugarEntre(momentos.length);
  // Todas van a un momento posterior: si no, seguir el hilo podría no acabar nunca.
  const esSucesion = (uno: unknown): uno is Sucesion =>
    esObjeto(uno) &&
    esMomentoDeLaLista(uno['desde']) &&
    esMomentoDeLaLista(uno['hacia']) &&
    uno['desde'] < uno['hacia'];
  const esRespuesta = (uno: unknown): uno is Respuesta =>
    esSucesion(uno) && 'porQue' in uno && esTexto(uno.porQue);
  const respuestas = listaDe(valor['respuestas'], esRespuesta);
  const sucesiones = listaDe(valor['sucesiones'], esSucesion);
  if (respuestas === null || sucesiones === null) return null;
  return { carpetas, capitulos, momentos, respuestas, sucesiones, antes, relacionadas };
}
