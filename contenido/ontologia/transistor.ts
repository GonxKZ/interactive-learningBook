import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'transistor',
  nombre: 'transistor',
  ingles: 'transistor',
  variantes: ['nMOS', 'pMOS'],
  necesidad:
    'Con relés ya se podía hacer que un circuito accionara a otro, pero cada interruptor llevaba una lámina de metal que tenía que moverse. Hacía falta un interruptor que obedeciera a una tensión sin mover nada.',
  definicion:
    'Pieza de semiconductor con tres terminales en la que la tensión de uno de ellos decide si circula corriente entre los otros dos. En un nMOS circula cuando esa tensión es alta y en un pMOS, cuando es baja.',
  frontera:
    'Tratarlo como un interruptor que está abierto o cerrado vale para razonar con ceros y unos. Deja fuera que tiene un umbral, que al conducir conserva algo de resistencia y que cortado todavía deja escapar un poco de corriente. Un nMOS no deja pasar un 1 entero ni un pMOS un 0 entero, y por eso cada uno va en su lado de la puerta.',
  falsosAmigos: [
    {
      palabra: 'gate',
      idioma: 'en',
      aclaracion:
        'En inglés se llama *gate* tanto el terminal que gobierna un transistor como una puerta lógica, que está hecha de varios transistores. En español las dos son «puerta». Este libro llama mando al terminal.',
    },
    {
      palabra: 'source',
      idioma: 'en',
      aclaracion:
        'La fuente (*source*) de un transistor es uno de sus dos extremos, el otro es el drenador (*drain*). No es la fuente de alimentación, aunque a veces esté unida a ella.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'puerta-logica',
      vinculo: 'parte-de',
      explicacion:
        'La puerta más pequeña, la que hace NO, tiene dos transistores. Una NAND de dos entradas tiene cuatro.',
    },
    {
      termino: 'cmos',
      vinculo: 'parte-de',
      explicacion:
        'CMOS junta los dos tipos de transistor en cada puerta, de modo que cuando uno conduce el otro está cortado.',
    },
  ],
  citas: [
    { recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.2' },
    { recurso: 'dive-into-systems-2020-c5-gates', lugar: '§5.3' },
  ],
});
