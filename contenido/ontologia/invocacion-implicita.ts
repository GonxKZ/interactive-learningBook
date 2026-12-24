import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'invocacion-implicita',
  nombre: 'invocación implícita',
  ingles: 'implicit invocation',
  variantes: ['implicit invocation'],
  necesidad:
    'Cuando pasa algo, hay que hacer varias cosas que no tienen que ver entre sí. Quien lo detecta no debería tener que conocerlas todas.',
  definicion:
    'Estilo en el que un componente anuncia un suceso y el sistema llama a las funciones que otros han apuntado para él.',
  frontera:
    'Quien anuncia no puede contar con el orden en que se llama a los demás, ni sabe cuándo han terminado. Para saber qué hace una función hay que saber quién está apuntado.',
  falsosAmigos: [
    {
      palabra: 'llamada asíncrona',
      idioma: 'es',
      aclaracion:
        'La invocación implícita puede hacerse en el momento y en el mismo hilo. Lo que no se sabe es a quién se llama.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'observer',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la manera de hacerlo con objetos.',
    },
    { termino: 'estilo-arquitectonico', vinculo: 'es-un', explicacion: 'El conector es el aviso.' },
  ],
  citas: [
    {
      recurso: '16_pap_1994_garlan_shaw_introduction_to_software_architecture',
      lugar: 'p. 9 a 11 (PDF 12 a 14)',
    },
  ],
});
