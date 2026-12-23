/** El motor de la mesa: reparte cada acción a la actividad que está en marcha y cuenta lo que ha pasado. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { textoDe } from '../comun/frase.ts';
import { RECETAS } from '../comun/recetas.ts';
import { analizando } from './analizar.ts';
import { asignando } from './asignar.ts';
import { escribiendo, textoEscrito } from './escribir.ts';
import { estudiar, ultimoNombre } from './estudio.ts';
import { falloDe, leyendo, materiaDe } from './leer.ts';
import type { Accion, Configuracion, Estado, Maquina, Suceso } from './modelo.ts';
import { piezasQuitables, quitando } from './quitar.ts';

/** Ejecuta `usar` con la máquina que corresponde al estado, sin perder el tipo de ninguno de los dos. */
function conSuMaquina<Resultado>(
  estado: Estado,
  usar: <E extends Estado>(maquina: Maquina<E>, estado: E) => Resultado,
): Resultado {
  switch (estado.actividad) {
    case 'analizar':
      return usar(analizando, estado);
    case 'leer':
      return usar(leyendo, estado);
    case 'escribir':
      return usar(escribiendo, estado);
    case 'quitar':
      return usar(quitando, estado);
    case 'asignar':
      return usar(asignando, estado);
  }
}

function iniciar(configuracion: Configuracion): Estado {
  switch (configuracion.actividad) {
    case 'analizar':
      return { ...configuracion, pasos: 0 };
    case 'leer':
      return { ...configuracion, leidas: [] };
    case 'escribir':
      return { ...configuracion, capas: [], base: null };
    case 'quitar':
      return { ...configuracion, probadas: [] };
    case 'asignar':
      return { ...configuracion, probados: [] };
  }
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  return conSuMaquina<Transicion<Estado, Suceso>>(estado, (maquina, suyo) => {
    const aplicada = maquina.aplicar(suyo, accion);
    if (!aplicada.procede)
      return { estado, sucesos: [{ clase: 'rechazo', texto: aplicada.texto, piezas: [] }] };
    const cambiadas = [...new Set(aplicada.tocadas)].filter((id: IdPieza) =>
      haCambiado(maquina.examinar(suyo, id), maquina.examinar(aplicada.estado, id)),
    );
    return {
      estado: aplicada.estado,
      sucesos: [{ clase: 'hecho', texto: aplicada.texto, piezas: cambiadas }],
    };
  });
}

const esNatural = (numero: number): boolean => Number.isSafeInteger(numero) && numero >= 0;
const sinRepetir = (lista: readonly unknown[]): boolean => new Set(lista).size === lista.length;

export const motorDeDeclaraciones: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab05/declaraciones',
  iniciar,
  reducir,
  siguiente: (estado) => conSuMaquina(estado, (maquina, suyo) => maquina.siguiente(suyo)),
  describir: (accion, estado) => conSuMaquina(estado, (maquina, suyo) => maquina.describir(accion, suyo)),
  narrar: ({ texto, piezas }) => (piezas.length === 0 ? { texto } : { texto, piezas }),
  piezas: (estado) => conSuMaquina(estado, (maquina, suyo) => maquina.piezas(suyo)),
  examinar: (estado, id) => conSuMaquina(estado, (maquina, suyo) => maquina.examinar(suyo, id)),
  invariantes: [
    {
      nombre: 'el analizador lee los símbolos en orden y no vuelve atrás',
      seCumple: (estado) => {
        if (estado.actividad !== 'analizar') return true;
        const { pasos } = estudiar(estado.texto, estado.lenguaje).analisis;
        const leidos = pasos.slice(0, estado.pasos).flatMap(({ simbolos }) => simbolos);
        return (
          esNatural(estado.pasos) &&
          estado.pasos <= pasos.length &&
          leidos.every((simbolo, posicion) => posicion === 0 || simbolo > (leidos[posicion - 1] ?? -1))
        );
      },
    },
    {
      nombre: 'lo que se ve de la frase es el principio de la frase entera',
      seCumple: (estado) => {
        if (estado.actividad !== 'analizar') return true;
        return estudiar(estado.texto, estado.lenguaje).nombres.every(({ frase }) =>
          textoDe(frase).startsWith(textoDe(frase.filter(({ paso }) => paso < estado.pasos))),
        );
      },
    },
    {
      nombre: 'del nombre hacia fuera no se salta ninguna capa',
      seCumple: (estado) => {
        if (estado.actividad !== 'leer') return true;
        const orden = materiaDe(estado)?.orden ?? [];
        return (
          estado.leidas.length <= orden.length &&
          estado.leidas.every((capa, posicion) => capa === orden[posicion])
        );
      },
    },
    {
      nombre: 'las recetas populares leen lo mismo que el compilador',
      exigible: (estado) => estado.actividad !== 'leer' || !estado.recetas,
      seCumple: (estado) => {
        if (estado.actividad !== 'leer' || !estado.recetas) return true;
        const materia = materiaDe(estado);
        if (materia === null) return true;
        return RECETAS.every(
          (receta) => (falloDe(receta, materia) ?? Number.POSITIVE_INFINITY) >= estado.leidas.length,
        );
      },
    },
    {
      nombre: 'lo que se escribe, leído otra vez, tiene las mismas capas que se han dicho',
      seCumple: (estado) => {
        if (estado.actividad !== 'escribir') return true;
        const texto = textoEscrito({ ...estado, base: estado.base ?? 'int' });
        const capas =
          ultimoNombre(estudiar(`struct S;\nextern ${texto}`, 'cpp'))?.declarado.lectura.capas ?? [];
        return (
          capas.length === estado.capas.length &&
          capas.every(({ clase }, posicion) => clase === estado.capas[posicion]?.clase)
        );
      },
    },
    {
      nombre: 'cada pieza y cada objeto se prueban una vez como mucho',
      seCumple: (estado) => {
        if (estado.actividad === 'quitar') {
          const todas = piezasQuitables(estudiar(estado.texto, estado.lenguaje)).map(({ id }) => id);
          return sinRepetir(estado.probadas) && estado.probadas.every((id) => todas.includes(id));
        }
        return (
          estado.actividad !== 'asignar' || (sinRepetir(estado.probados) && estado.probados.every(esNatural))
        );
      },
    },
  ],
};
