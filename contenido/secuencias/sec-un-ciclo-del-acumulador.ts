import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

/** Los tiempos son los del instrumento `ins-reloj-y-camino-critico` con cuatro cifras y un periodo de 16 pasos. */
const secuencia: Secuencia = {
  id: 'sec-un-ciclo-del-acumulador',
  titulo: 'Un ciclo del acumulador, de flanco a flanco',
  unidadDeTiempo: 'pasos',
  participantes: [
    { id: 'reloj', nombre: 'Reloj', queEs: 'Sube cada 16 pasos.', termino: 'reloj' },
    {
      id: 'registro',
      nombre: 'Registro',
      queEs: 'Cuatro biestables que guardan lo que se lleva sumado.',
      termino: 'registro',
    },
    {
      id: 'sumador',
      nombre: 'Sumador',
      queEs: 'Cuatro sumadores completos en cascada. Su otra entrada es el siguiente número de la lista.',
      termino: 'sumador',
    },
  ],
  intercambios: [
    {
      id: 'primer-flanco',
      de: 'reloj',
      a: 'registro',
      sale: 0,
      llega: 0,
      texto: 'sube',
      explicacion: 'El registro copia lo que hay en la salida del sumador y deja de mirar.',
    },
    {
      id: 'dato-nuevo',
      de: 'registro',
      a: 'sumador',
      sale: 3,
      llega: 3,
      texto: 'el 5',
      explicacion:
        'Tres pasos después, en las cifras que ya estaban quietas, la salida del registro enseña lo copiado y el sumador tiene un sumando nuevo.',
    },
    {
      id: 'suma-lista',
      de: 'sumador',
      a: 'registro',
      sale: 13,
      llega: 13,
      texto: 'el 8',
      explicacion:
        'En el peor caso, diez pasos más tarde la suma está quieta en la entrada del registro, que todavía no la copia.',
    },
    {
      id: 'segundo-flanco',
      de: 'reloj',
      a: 'registro',
      sale: 16,
      llega: 16,
      texto: 'sube',
      explicacion: 'El registro copia el 8, que llevaba quieto tres pasos, uno más de los que necesita.',
    },
  ],
  actividades: [
    {
      id: 'copia',
      de: 'registro',
      desde: 0,
      hasta: 3,
      texto: 'cambia',
      explicacion: 'Sus puertas cruzadas se asientan en el valor nuevo.',
      espera: false,
    },
    {
      id: 'guarda',
      de: 'registro',
      desde: 3,
      hasta: 16,
      texto: 'guarda',
      explicacion: 'Enseña lo mismo todo el rato, haga lo que haga el sumador.',
      espera: true,
    },
    {
      id: 'tumbos',
      de: 'sumador',
      desde: 0,
      hasta: 13,
      texto: 'da tumbos',
      explicacion: 'Su salida pasa por valores que no son ninguna suma mientras viaja el acarreo.',
      espera: false,
    },
    {
      id: 'quieto',
      de: 'sumador',
      desde: 13,
      hasta: 16,
      texto: 'quieto',
      explicacion: 'El resultado no se mueve. Los dos últimos pasos son los de preparación.',
      espera: true,
    },
  ],
  citas: [{ recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.3' }],
};

export default secuencia;
