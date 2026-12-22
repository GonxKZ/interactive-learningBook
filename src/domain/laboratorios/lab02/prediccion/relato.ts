/** Lo que cuenta la mesa `prediccion`: cómo se dice cada acción, cada apuesta y cada resultado. */
import type { Narracion } from '../../nucleo/motor.ts';
import { contar, hexadecimal } from '../comun/textos.ts';
import { dice } from './predictores.ts';
import { saltosDeGolpe } from './tira.ts';
import type {
  AccionDePrediccion,
  Aprendizaje,
  Apuesta,
  Cambio,
  ConfiguracionDelPredictor,
  EstadoDePrediccion,
  Lectura,
  Sitio,
  SucesoDePrediccion,
  TipoDePredictor,
} from './tipos.ts';

export const NOMBRE_DEL_PREDICTOR: Readonly<Record<TipoDePredictor, string>> = {
  'no-se-toma': 'Nunca se toma',
  'se-toma': 'Siempre se toma',
  'hacia-atras': 'Hacia atrás se toma y hacia delante no',
  'un-bit': 'Un bit por salto',
  'dos-bits': 'Dos bits por salto',
  gshare: 'gshare: la dirección y la historia mezcladas',
  tage: 'TAGE: varias tablas con historias cada vez más largas',
};

const REGLA: Readonly<Partial<Record<TipoDePredictor, string>>> = {
  'no-se-toma': 'Su regla es decir siempre que no',
  'se-toma': 'Su regla es decir siempre que sí',
  'hacia-atras': 'Su regla es que un salto hacia atrás se toma y uno hacia delante no',
};

/** Los últimos resultados, del más viejo al más reciente: «SSN». */
export const historiaEnLetras = (historia: number, cuantos: number): string =>
  Array.from({ length: cuantos }, (_, orden) =>
    ((historia >>> (cuantos - 1 - orden)) & 1) === 1 ? 'S' : 'N',
  ).join('');

const OPINION_CON_DOS_BITS = ['no', 'no, sin mucha seguridad', 'sí, sin mucha seguridad', 'sí'];

/** Lo que significa el valor de un contador. */
export function opinion({ tipo }: ConfiguracionDelPredictor, tabla: number, contador: number): string {
  if (tabla === 0 && tipo !== 'un-bit') return OPINION_CON_DOS_BITS[contador] ?? '';
  return contador >= (tabla === 0 ? 1 : 4) ? 'sí' : 'no';
}

/** Un salto del programa se dice como está escrito; los inventados, con su nombre. */
const nombrar = ({ texto }: Sitio): string =>
  texto === 'tu salto' ? texto : /^salto [A-Z]$/u.test(texto) ? `el ${texto}` : `\`${texto}\``;
const conMayuscula = (frase: string): string => frase.charAt(0).toUpperCase() + frase.slice(1);

const nombreDeTabla = ({ tabla, entrada }: Pick<Lectura, 'tabla' | 'entrada'>): string =>
  tabla === 0
    ? `El contador ${String(entrada)}`
    : `La entrada ${String(entrada)} de la tabla ${String(tabla)}`;

function porQue(
  predictor: ConfiguracionDelPredictor,
  historia: number,
  { decide, suplente }: Apuesta,
): string {
  if (decide === null) return `${REGLA[predictor.tipo] ?? ''}.`;
  const valor = String(decide.contador);
  if (decide.tabla > 0) {
    const longitud = predictor.historias[decide.tabla - 1] ?? 0;
    const otra =
      suplente !== null && dice(predictor, suplente) !== dice(predictor, decide)
        ? ` Sin ella habría dicho lo contrario.`
        : '';
    const resultados =
      longitud === 1 ? 'del último resultado' : `de los últimos ${String(longitud)} resultados`;
    return `La tabla ${String(decide.tabla)} tiene apuntado un caso con la misma etiqueta, que sale de la dirección y ${resultados}. Su contador vale ${valor}.${otra}`;
  }
  const lugar = `el contador ${String(decide.entrada)}, que vale ${valor}: ${opinion(predictor, 0, decide.contador ?? 0)}`;
  switch (predictor.tipo) {
    case 'gshare':
      return `Mezcla la dirección con los últimos resultados, ${historiaEnLetras(historia, predictor.bitsDeHistoria)}, y sale ${lugar}.`;
    case 'tage':
      return `Ninguna tabla con etiqueta conoce este caso. Queda ${lugar}.`;
    case 'un-bit':
    case 'dos-bits':
    case 'no-se-toma':
    case 'se-toma':
    case 'hacia-atras':
      return `Mira ${lugar}.`;
  }
}

const sinLaPila = (clase: Sitio['clase'], { pila }: ConfiguracionDelPredictor): string =>
  clase !== 'vuelta'
    ? 'El predictor'
    : pila === 0
      ? 'El predictor no tiene pila y'
      : 'En la pila no queda nada y el predictor';

function contarApuesta(
  sitio: Sitio,
  apuesta: Apuesta,
  predictor: ConfiguracionDelPredictor,
  historia: number,
): string {
  const { clase } = sitio;
  const nombre = nombrar(sitio);
  if (clase === 'condicional')
    return `El predictor apuesta a que ${nombre} ${apuesta.tomado ? 'salta' : 'no salta'}. ${porQue(predictor, historia, apuesta)}`;
  const adonde = apuesta.destino === null ? '' : hexadecimal(apuesta.destino);
  switch (apuesta.quien) {
    case 'pila':
      return `${nombre} va a donde diga un registro. El predictor saca de la pila la última dirección guardada, ${adonde}, y apuesta por ella.`;
    case 'ultimo-destino':
      return `${nombre} va a donde diga un registro. ${sinLaPila(clase, predictor)} apuesta por el sitio al que fue la última vez, ${adonde}.`;
    case 'nadie':
    case 'regla':
    case 'tabla':
      return `${nombre} va a donde diga un registro, y es la primera vez que pasa por aquí. El predictor no tiene ninguna dirección por la que apostar.`;
  }
}

export function contarCambio({ antes, despues, ...lugar }: Cambio): string {
  const donde = nombreDeTabla(lugar);
  if (antes === despues) return `${donde} se queda en ${String(antes)}.`;
  return `${donde} ${despues > antes ? 'sube' : 'baja'} de ${String(antes)} a ${String(despues)}.`;
}

function contarAprendido({ contador, utilidad }: Aprendizaje): string {
  const frases = contador === null ? [] : [contarCambio(contador)];
  if (utilidad !== null)
    frases.push(
      utilidad.despues > utilidad.antes
        ? `Ha hecho falta, y su utilidad sube a ${String(utilidad.despues)}.`
        : `Sin ella se habría acertado, y su utilidad baja a ${String(utilidad.despues)}.`,
    );
  return frases.map((frase) => ` ${frase}`).join('');
}

const listar = (tablas: readonly number[]): string =>
  tablas.length === 1
    ? `la tabla ${String(tablas[0])}`
    : `las tablas ${tablas.slice(0, -1).join(', ')} y ${String(tablas.at(-1))}`;

function texto(suceso: SucesoDePrediccion): string {
  switch (suceso.tipo) {
    case 'apuesta':
      return contarApuesta(suceso.sitio, suceso.apuesta, suceso.predictor, suceso.historia);
    case 'resultado': {
      const { sitio, salto, acierto, ciclos, aprendido } = suceso;
      const hecho =
        sitio.clase === 'condicional'
          ? `${conMayuscula(nombrar(sitio))} ${salto.tomado ? 'salta' : 'no salta'}`
          : `${nombrar(sitio)} va a ${hexadecimal(salto.destino)}`;
      const fallo = `Fallo: lo que ha entrado detrás no servía y se pierden ${contar(ciclos, 'ciclo', 'ciclos')}.`;
      return `${hecho}. ${acierto ? 'Acierto.' : fallo}${contarAprendido(aprendido)}`;
    }
    case 'estrena': {
      const { tabla, entrada } = suceso.entrada;
      const recuerda =
        suceso.historia === 1 ? 'el último resultado' : `los últimos ${String(suceso.historia)} resultados`;
      const vieja = suceso.habia ? ' Tira la que había, que no servía de nada.' : '';
      return `Como ha fallado, apunta el caso en la entrada ${String(entrada)} de la tabla ${String(tabla)}, que distingue por ${recuerda}.${vieja}`;
    }
    case 'sin-sitio':
      return `Quiere apuntar el caso con más historia, pero en ${listar(suceso.tablas)} la entrada que le toca todavía es útil. No la tira y le quita un punto.`;
    case 'llamada': {
      const { sitio, vuelta, perdida } = suceso;
      if (suceso.pila === 0)
        return `\`${sitio.texto}\` llama a una función. Habrá que volver a ${hexadecimal(vuelta)}, y este predictor no tiene dónde apuntarlo.`;
      const llena =
        perdida === null ? '' : ` Estaba llena, y se pierde la más vieja, ${hexadecimal(perdida)}.`;
      return `\`${sitio.texto}\` llama a una función. El predictor apila la dirección de vuelta, ${hexadecimal(vuelta)}.${llena}`;
    }
    case 'lote':
      return `Pasan ${contar(suceso.saltos, 'salto', 'saltos')} y ${suceso.fallos === 0 ? 'los acierta todos' : `falla ${String(suceso.fallos)}`}.`;
    case 'fin':
      return `${suceso.cortada ? 'El programa seguía, pero aquí se deja de grabar.' : 'Ya no quedan saltos.'} De ${contar(suceso.apostados, 'apuesta', 'apuestas')} ha fallado ${String(suceso.fallos)}.`;
    case 'ya-termino':
      return 'Ya no quedan saltos en la tira. Cambia algo o vuelve al principio.';
    case 'no-decides':
      return 'En esta tira los resultados ya están decididos. Para decidirlos tú, elige la tira en la que el salto eres tú.';
    case 'decides-tu':
      return 'Falta tu parte: di si el salto se toma o no.';
    case 'ya-esta-la-apuesta':
      return 'El predictor ya ha apostado. Falta ver qué hace el salto.';
    case 'con-errores':
      return `No se puede leer la tira. En la línea ${String(suceso.linea)}: ${suceso.mensaje}`;
  }
}

export const narrar = (suceso: SucesoDePrediccion): Narracion => ({
  texto: texto(suceso),
  piezas: suceso.piezas,
});

export function describir(accion: AccionDePrediccion, estado: EstadoDePrediccion): string {
  const numero = String(estado.resueltos.length + 1);
  const toca = estado.sitios[estado.tira[estado.resueltos.length]?.sitio ?? -1];
  const esLlamada = toca?.clase === 'llamada' && accion.tipo !== 'varios' && accion.tipo !== 'decidir';
  if (esLlamada) return `Pasa el salto ${numero}, que es una llamada`;
  switch (accion.tipo) {
    case 'apostar':
      return `El predictor apuesta por el salto ${numero}`;
    case 'resolver':
      return `Se sabe qué hace el salto ${numero}`;
    case 'salto':
      return `Pasa entero el salto ${numero}`;
    case 'varios': {
      const cuantos = saltosDeGolpe(accion.cuantos);
      return cuantos === 1 ? 'Pasa 1 salto seguido' : `Pasan ${String(cuantos)} saltos seguidos`;
    }
    case 'decidir':
      return `Decides que el salto ${numero} ${accion.tomado ? 'se toma' : 'no se toma'}`;
  }
}
