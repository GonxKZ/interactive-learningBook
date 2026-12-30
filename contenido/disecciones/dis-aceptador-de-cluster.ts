/**
 * El código es la clase `Acceptor` de `cluster/code/cluster.py`, de «500 Lines or Less», con una
 * línea larga partida en dos. Su licencia:
 *
 * The MIT License (MIT)
 *
 * Copyright (c) Dustin J. Mitchell
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
 * associated documentation files (the "Software"), to deal in the Software without restriction,
 * including without limitation the rights to use, copy, modify, merge, publish, distribute,
 * sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or
 * substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT
 * NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
 * DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT
 * OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */
import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CLUSTER = '16_lib_2016_aosa_500l_clustering_by_consensus';
const LAMPORT = '16_pap_2001_lamport_paxos_made_simple';

const texto = `class Acceptor(Role):

    def __init__(self, node):
        super(Acceptor, self).__init__(node)
        self.ballot_num = NULL_BALLOT
        self.accepted_proposals = {}  # {slot: (ballot_num, proposal)}

    def do_Prepare(self, sender, ballot_num):
        if ballot_num > self.ballot_num:
            self.ballot_num = ballot_num
            # we've heard from a scout, so it might be the next leader
            self.node.send([self.node.address], Accepting(leader=sender))

        self.node.send([sender], Promise(ballot_num=self.ballot_num,
            accepted_proposals=self.accepted_proposals))

    def do_Accept(self, sender, ballot_num, slot, proposal):
        if ballot_num >= self.ballot_num:
            self.ballot_num = ballot_num
            acc = self.accepted_proposals
            if slot not in acc or acc[slot][0] < ballot_num:
                acc[slot] = (ballot_num, proposal)

        self.node.send([sender], Accepted(
            slot=slot, ballot_num=self.ballot_num))
`;

const diseccion: Diseccion = {
  id: 'dis-aceptador-de-cluster',
  titulo: 'El aceptador de Cluster, entero',
  pregunta: '¿Dónde dice que no?',
  gramatica: 'python',
  texto,
  seLee:
    'Guarda el número más alto que ha visto y lo que ha aceptado en cada posición. Contesta siempre, con el número por el que va.',
  tramos: {
    memoria: [{ linea: 5, columna: 9, lineaFinal: 6, columnaFinal: 71 }],
    'memoria/numero': [{ linea: 5, columna: 9, lineaFinal: 5, columnaFinal: 38 }],
    'memoria/aceptadas': [{ linea: 6, columna: 9, lineaFinal: 6, columnaFinal: 71 }],
    prepara: [{ linea: 8, columna: 5, lineaFinal: 15, columnaFinal: 57 }],
    'prepara/promesa': [{ linea: 9, columna: 9, lineaFinal: 10, columnaFinal: 41 }],
    'prepara/aviso': [{ linea: 12, columna: 13, lineaFinal: 12, columnaFinal: 74 }],
    'prepara/respuesta': [{ linea: 14, columna: 9, lineaFinal: 15, columnaFinal: 57 }],
    acepta: [{ linea: 17, columna: 5, lineaFinal: 25, columnaFinal: 52 }],
    'acepta/condicion': [{ linea: 18, columna: 9, lineaFinal: 18, columnaFinal: 42 }],
    'acepta/sube': [{ linea: 19, columna: 13, lineaFinal: 19, columnaFinal: 41 }],
    'acepta/apunta': [{ linea: 21, columna: 13, lineaFinal: 22, columnaFinal: 51 }],
    'acepta/respuesta': [{ linea: 24, columna: 9, lineaFinal: 25, columnaFinal: 52 }],
  },
  piezas: [
    {
      id: 'memoria',
      padre: null,
      nombre: 'Lo que recuerda',
      categoria: 'implementacion',
      queEs: 'Un número y un diccionario.',
      porQue: 'Es todo lo que un aceptador necesita saber.',
      detalle: [
        'Está en la memoria. Si la máquina se apaga lo pierde, y el autor avisa de que no puede ser.',
      ],
      cita: { recurso: CLUSTER, lugar: '«Persistent Storage»' },
    },
    {
      id: 'memoria/numero',
      padre: 'memoria',
      nombre: 'El número más alto',
      ingles: 'ballot number',
      categoria: 'implementacion',
      queEs: 'Lo que ha prometido. Hay uno solo, y vale para todas las posiciones.',
      porQue: 'Así un líder pregunta una vez, y no una por cada orden.',
      sinElla: 'Aceptaría propuestas de líderes que ya no lo son.',
      termino: 'multi-paxos',
      cita: { recurso: CLUSTER, lugar: '«Multi-Paxos»' },
    },
    {
      id: 'memoria/aceptadas',
      padre: 'memoria',
      nombre: 'Lo aceptado',
      categoria: 'implementacion',
      queEs: 'Por cada posición, la propuesta que ha aceptado y con qué número.',
      porQue: 'El número va con ella porque quien lea varias tendrá que saber cuál es la más alta.',
      sinElla: 'Un líder nuevo no se enteraría de lo que se eligió antes de él.',
      detalle: ['No se borra nunca, y crece mientras el grupo esté en marcha.'],
    },
    {
      id: 'prepara',
      padre: null,
      nombre: 'La primera fase',
      categoria: 'implementacion',
      queEs: 'Lo que hace cuando le llega un `Prepare`.',
      porQue: 'Alguien quiere mandar, y pregunta si puede.',
      cita: { recurso: CLUSTER, lugar: '«Acceptor»' },
    },
    {
      id: 'prepara/promesa',
      padre: 'prepara',
      nombre: 'La promesa',
      categoria: 'implementacion',
      queEs: 'Si el número es más alto que el suyo, se lo queda.',
      porQue: 'Desde esta línea, lo que venga con uno más bajo no entra.',
      sinElla: 'Prometería de palabra, y después aceptaría cualquier cosa.',
      cita: { recurso: LAMPORT, lugar: '§2.2, p. 8' },
    },
    {
      id: 'prepara/aviso',
      padre: 'prepara',
      nombre: 'Un aviso a la réplica',
      categoria: 'implementacion',
      queEs: 'Un mensaje a su propia máquina, para que la réplica sepa a quién mandar las órdenes.',
      porQue: 'Quien acaba de recibir una promesa será probablemente el próximo líder.',
      sinElla: 'La réplica lo sabría más tarde. Paxos no lo necesita.',
      termino: 'proponente-distinguido',
      cita: { recurso: CLUSTER, lugar: '«Power Struggles»' },
    },
    {
      id: 'prepara/respuesta',
      padre: 'prepara',
      nombre: 'La respuesta',
      categoria: 'implementacion',
      queEs: 'Manda su número y todo lo que tiene aceptado, haya prometido ahora o no.',
      porQue: 'Si el número que vuelve no es el que se mandó, quien preguntaba sabe que ha perdido.',
      detalle: ['En el artículo de Lamport, quien ya ha prometido otro más alto puede callarse.'],
      cita: { recurso: LAMPORT, lugar: '§2.2, p. 9' },
    },
    {
      id: 'acepta',
      padre: null,
      nombre: 'La segunda fase',
      categoria: 'implementacion',
      queEs: 'Lo que hace cuando le llega un `Accept`, que ya trae la posición y la orden.',
      porQue: 'Es el voto.',
      cita: { recurso: CLUSTER, lugar: '«Acceptor»' },
    },
    {
      id: 'acepta/condicion',
      padre: 'acepta',
      nombre: 'Donde dice que no',
      categoria: 'implementacion',
      queEs: 'Solo acepta si el número es igual o mayor que el que prometió.',
      porQue: 'Igual es lo normal, porque es el mismo líder que preguntó.',
      sinElla: 'La promesa no serviría de nada, y se podrían elegir dos órdenes.',
      cita: { recurso: LAMPORT, lugar: '§2.2, p. 8' },
    },
    {
      id: 'acepta/sube',
      padre: 'acepta',
      nombre: 'Aceptar también promete',
      categoria: 'implementacion',
      queEs: 'Se queda con el número de lo que acepta, por si no le había llegado el `Prepare`.',
      porQue: 'Después de aceptar algo con el 2 no debe aceptar otra cosa con el 1.',
      sinElla: 'Haría falta que al menos no cambiara lo apuntado por algo con un número más bajo.',
    },
    {
      id: 'acepta/apunta',
      padre: 'acepta',
      nombre: 'Apuntarlo',
      categoria: 'implementacion',
      queEs: 'Lo guarda si esa posición estaba vacía o tenía algo con un número más bajo.',
      porQue: 'Un `Accept` repetido no cambia nada, y se puede mandar las veces que haga falta.',
    },
    {
      id: 'acepta/respuesta',
      padre: 'acepta',
      nombre: 'El recibo',
      categoria: 'implementacion',
      queEs: 'Otra vez el número por el que va, acepte o no.',
      porQue: 'Si es el que venía en el `Accept`, cuenta como voto. Si es más alto, hay otro líder.',
      sinElla: 'Un líder que ya no lo es insistiría sin enterarse.',
    },
  ],
  relaciones: [
    {
      tipo: 'posee',
      desde: 'memoria',
      hacia: 'memoria/numero',
      explicacion: 'Uno para toda la lista.',
    },
    {
      tipo: 'transforma',
      desde: 'prepara/promesa',
      hacia: 'memoria/numero',
      explicacion: 'Solo hacia arriba.',
    },
    {
      tipo: 'controla',
      desde: 'memoria/numero',
      hacia: 'acepta/condicion',
      explicacion: 'Con este número se compara.',
    },
    {
      tipo: 'transforma',
      desde: 'acepta/sube',
      hacia: 'memoria/numero',
      explicacion: 'También hacia arriba, o lo deja igual.',
    },
    {
      tipo: 'controla',
      desde: 'acepta/condicion',
      hacia: 'acepta/apunta',
      explicacion: 'Si no se cumple, no se llega a apuntar nada.',
    },
    {
      tipo: 'transforma',
      desde: 'acepta/apunta',
      hacia: 'memoria/aceptadas',
      explicacion: 'Pone la orden en su posición.',
    },
    {
      tipo: 'alimenta',
      desde: 'memoria/aceptadas',
      hacia: 'prepara/respuesta',
      explicacion: 'Va entero en la respuesta, y así se entera el líder nuevo.',
    },
    {
      tipo: 'alimenta',
      desde: 'memoria/numero',
      hacia: 'acepta/respuesta',
      explicacion: 'Es lo que dice si ha votado.',
    },
    {
      tipo: 'precede',
      desde: 'prepara',
      hacia: 'acepta',
      explicacion: 'Una vez para el líder. Después van muchas de la segunda por cada una de la primera.',
    },
    {
      tipo: 'necesita',
      desde: 'prepara/aviso',
      hacia: 'prepara/promesa',
      explicacion: 'Solo se avisa si el número era más alto.',
    },
  ],
  recorridos: [
    {
      id: 'un-lider-viejo',
      titulo: 'Llega un `Accept` de un líder que ya no lo es',
      pasos: [
        { pieza: 'memoria/numero', texto: 'Va por el 2, que prometió hace un momento.' },
        { pieza: 'acepta/condicion', texto: 'El mensaje trae un 1. No es igual ni mayor.' },
        { pieza: 'memoria/aceptadas', texto: 'Se queda como estaba.' },
        { pieza: 'acepta/respuesta', texto: 'Contesta con un 2, y el líder viejo se entera.' },
      ],
    },
  ],
  fuentes: [
    { recurso: CLUSTER, lugar: '«Acceptor»' },
    { recurso: LAMPORT, lugar: '§2.2, pp. 7-9' },
  ],
};

export default diseccion;
