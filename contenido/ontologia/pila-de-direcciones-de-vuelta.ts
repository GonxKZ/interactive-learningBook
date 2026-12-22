import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pila-de-direcciones-de-vuelta',
  nombre: 'pila de direcciones de vuelta',
  ingles: 'return address stack',
  variantes: ['return address stack', 'return stack buffer', 'pila de retornos'],
  necesidad:
    'Una función vuelve cada vez al sitio desde el que la llamaron, y repetir el último destino falla casi siempre.',
  definicion:
    'Pila pequeña que tiene el núcleo para adivinar los `ret`. Cada `call` que se busca apila en ella la dirección de la instrucción siguiente, y cada `ret` saca la de arriba.',
  frontera:
    'Es una copia para ir adelantando trabajo. La dirección que vale es la que está en la pila del programa, en la memoria, y se comprueba al ejecutar el `ret`. Tiene pocas entradas, y las llamadas más hondas pierden las suyas.',
  falsosAmigos: [
    {
      palabra: 'pila',
      idioma: 'es',
      aclaracion:
        'La de siempre está en la memoria y guarda también variables y registros. Esta solo tiene direcciones, y el programa no puede leerla.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'btb',
      vinculo: 'alternativa-a',
      explicacion: 'Acierta los `ret` que la BTB fallaría por recordar solo el último destino.',
    },
  ],
  citas: [
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.8.1.3, p. 22' },
    { recurso: 'mutlu-eth-2022-lec18-branch-prediction', lugar: 'p. 117' },
  ],
});
