/**
 * La misma lista de números en varios lenguajes: dónde cae cada uno y cuánta memoria hay que traer para
 * sumarlos.
 *
 * `memoria.ts` coloca las listas y escribe sus bytes; `leer.ts` suma leyendo esos bytes y cuenta las
 * líneas de caché que ha hecho falta traer. Todas las listas avanzan a la vez, número a número.
 */
import type { Motor, Transicion } from '../../nucleo/motor.ts';
import { LENGUAJES } from '../comun/frases.ts';
import { describir } from './describir.ts';
import { numeroEn, parejaPendiente, quedanNumeros, yaComparada } from './estado.ts';
import type { Estado, Franja } from './estado.ts';
import { contarLineas, leerNumero } from './leer.ts';
import { bytesPedidos, cabe, disponerLista } from './memoria.ts';
import { narrar } from './narrar.ts';
import { tipoDeLista } from './nombres.ts';
import { compararCon, examinar, piezas } from './piezas.ts';
import type { Accion, Suceso } from './sucesos.ts';
import type { Configuracion, Numero, Pareja } from './tipos.ts';

const MAXIMO = 1000;
/** Cabe en todos los tipos que puede tener una lista. */
const SI_NO_CABE = 1;

const acotar = (valor: number, maximo: number): number =>
  Math.min(maximo, Math.max(1, Math.trunc(valor) || 1));

function iniciar(pedida: Configuracion): Estado {
  const { listas } = pedida;
  const validos = pedida.numeros
    .slice(0, MAXIMO)
    .map((numero) => (listas.every((lista) => cabe(lista, numero)) ? numero : SI_NO_CABE));
  const numeros = validos.length === 0 ? [SI_NO_CABE] : validos;
  const configuracion = { ...pedida, numeros, porPaso: acotar(pedida.porPaso, numeros.length) };
  const franjas = listas.map((lista, posicion): Franja => {
    const iguales = listas.filter(({ lenguaje }) => lenguaje === lista.lenguaje).length;
    const anteriores = listas.slice(0, posicion).filter(({ lenguaje }) => lenguaje === lista.lenguaje).length;
    const id = anteriores === 0 ? lista.lenguaje : `${lista.lenguaje}-${anteriores + 1}`;
    return {
      id,
      nombre: iguales === 1 ? LENGUAJES[lista.lenguaje] : `\`${tipoDeLista(lista)}\``,
      lista,
      memoria: disponerLista(lista, configuracion),
      suma: 0,
    };
  });
  return { configuracion, franjas, leidos: 0, comparadas: [] };
}

function sumar(estado: Estado, cuantos: number): Transicion<Estado, Suceso> {
  if (!quedanNumeros(estado)) return { estado, sucesos: [{ tipo: 'acabado' }] };
  const { numeros } = estado.configuracion;
  const desde = estado.leidos;
  const hasta = Math.min(numeros.length, desde + cuantos);
  const franjas = estado.franjas.map((franja): Franja => {
    let { suma } = franja;
    for (let puesto = desde; puesto < hasta; puesto += 1) suma += leerNumero(franja, numeros, puesto) ?? 0;
    return { ...franja, suma };
  });
  return {
    estado: { ...estado, franjas, leidos: hasta },
    sucesos: [
      {
        tipo: 'suma',
        desde,
        hasta,
        numero: hasta - desde === 1 ? numeroEn(estado, desde) : 'varios',
        lecturas: franjas.map((franja) => ({
          id: franja.id,
          en: franja.nombre,
          lineas: contarLineas(franja.memoria, hasta).lineas - contarLineas(franja.memoria, desde).lineas,
        })),
        total: franjas[0]?.suma ?? 0,
        quedan: hasta < numeros.length,
      },
    ],
  };
}

function comparar(estado: Estado, [uno, otro]: Pareja): Transicion<Estado, Suceso> {
  const { numeros } = estado.configuracion;
  const falta = [uno, otro].find((puesto) => !(puesto in numeros));
  if (falta !== undefined) return noExiste(estado, falta);
  const repetida = yaComparada(estado, [uno, otro]);
  return {
    estado: repetida ? estado : { ...estado, comparadas: [...estado.comparadas, [uno, otro]] },
    sucesos: [
      {
        tipo: 'compara',
        uno,
        otro,
        numeros: [numeroEn(estado, uno), numeroEn(estado, otro)],
        igualdades: estado.franjas.map((franja) => ({
          id: franja.id,
          en: franja.nombre,
          ...compararCon(estado, franja, [uno, otro]),
        })),
        repetida,
      },
    ],
  };
}

const noExiste = (estado: Estado, puesto: number): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ tipo: 'no-existe', puesto, cuantos: estado.configuracion.numeros.length }],
});

function cambiar(estado: Estado, puesto: number, numero: Numero): Transicion<Estado, Suceso> {
  const { configuracion, franjas } = estado;
  if (!(puesto in configuracion.numeros)) return noExiste(estado, puesto);
  const pequena = franjas.find(({ lista }) => !cabe(lista, numero));
  if (pequena !== undefined) {
    return { estado, sucesos: [{ tipo: 'no-cabe', numero, en: `\`${tipoDeLista(pequena.lista)}\`` }] };
  }
  const antes = numeroEn(estado, puesto);
  if (antes === numero) return { estado, sucesos: [{ tipo: 'igual', puesto, numero }] };
  const nuevo = iniciar({ ...configuracion, numeros: configuracion.numeros.with(puesto, numero) });
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'cambia',
        puesto,
        antes,
        ahora: numero,
        listas: franjas.map(({ id, nombre, memoria }, posicion) => ({
          id,
          en: nombre,
          antes: bytesPedidos(memoria),
          ahora: bytesPedidos(nuevo.franjas[posicion]?.memoria ?? memoria),
        })),
      },
    ],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'paso':
      return sumar(estado, estado.configuracion.porPaso);
    case 'uno':
      return sumar(estado, 1);
    case 'cambiar':
      return cambiar(estado, accion.puesto, accion.numero);
    case 'comparar':
      return comparar(estado, [accion.uno, accion.otro]);
  }
}

function siguiente(estado: Estado): Accion | null {
  if (quedanNumeros(estado)) return { tipo: 'paso' };
  const pareja = parejaPendiente(estado);
  return pareja === null ? null : { tipo: 'comparar', uno: pareja[0], otro: pareja[1] };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab06/una-lista-de-numeros',
  iniciar,
  reducir,
  siguiente,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'todas las listas han sumado los mismos números',
      seCumple: ({ configuracion, franjas, leidos }) => {
        const esperada = configuracion.numeros
          .slice(0, leidos)
          .reduce<number>((suma, numero) => suma + (numero ?? 0), 0);
        return franjas.every(({ suma }) => suma === esperada);
      },
    },
    {
      nombre: 'ningún número suelto cae dentro del arreglo de su lista',
      seCumple: ({ configuracion, franjas }) =>
        franjas.every(({ memoria: { arreglo, sitios } }) => {
          const fin = arreglo.direccion + arreglo.bytesPorElemento * configuracion.numeros.length;
          return sitios.every((sitio) => sitio === null || sitio >= fin || sitio < arreglo.direccion);
        }),
    },
  ],
};
