import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'maquina-virtual-de-sistema',
  nombre: 'Máquina virtual de sistema',
  ingles: 'system virtual machine',
  variantes: ['máquina virtual de sistema', 'máquinas virtuales de sistema', 'system virtual machine'],
  necesidad:
    'Hay que ejecutar un sistema operativo sin tener para él un ordenador de verdad, y ese sistema no va a cambiar una línea para adaptarse.',
  definicion:
    'Ordenador fingido por un [[hipervisor|hipervisor]], con su procesador, su memoria y sus dispositivos, en el que arranca un [[sistema-operativo|sistema operativo]] completo. Sus instrucciones las ejecuta el procesador de verdad.',
  frontera:
    'Su memoria «física» no es la de la máquina, y sus dispositivos pueden no parecerse a los que hay. El tiempo tampoco es el suyo, porque mientras corre otro invitado él está parado y no lo sabe.',
  falsosAmigos: [
    {
      palabra: 'máquina virtual',
      idioma: 'es',
      aclaracion:
        'La de Java o la de Python también se llaman así y son otra cosa. Son programas que ejecutan un código inventado para ellas, dentro de un proceso corriente y sin ningún sistema operativo dentro.',
    },
    {
      palabra: 'contenedor',
      idioma: 'es',
      aclaracion:
        'Un contenedor no tiene núcleo propio. Son procesos del mismo Linux que los demás, a los que el núcleo enseña menos cosas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'proceso',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un proceso cree tener un procesador y una memoria. Una máquina virtual los tiene con sus tablas de páginas, sus interrupciones y sus dispositivos, y dentro caben muchos procesos.',
    },
    {
      termino: 'traduccion-anidada',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la manera corriente de darle una memoria «física» que empieza en cero.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-b-vmm-intro', lugar: '§B.1 y §B.2' },
    { recurso: '03-paper-2002-waldspurger-esx-2002', lugar: '§1' },
  ],
});
