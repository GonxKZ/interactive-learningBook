import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'dependencia-de-direccion',
  nombre: 'dependencia de dirección',
  ingles: 'address dependency',
  variantes: ['dependencias de dirección', 'address dependency'],
  necesidad:
    'Al seguir un puntero que acaba de publicar otro hilo hay que ver el objeto terminado. Poner una barrera en cada puntero que se sigue sale caro.',
  definicion:
    'La hay entre una lectura y un acceso posterior cuando con lo leído se calcula en qué dirección se hace el segundo. En Arm, en RISC-V y en Power basta para que los dos se vean en ese orden.',
  frontera:
    'Es una promesa del procesador sobre las instrucciones que le llegan. El compilador puede quitar la dependencia si la cuenta no hace falta, y ni C ni C++ la respetan. Ata la lectura con ese acceso y con ninguno más.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'barrera-de-memoria',
      vinculo: 'alternativa-a',
      explicacion:
        'Ordena una pareja sin gastar ninguna instrucción. La barrera ordena todo lo que tiene a los lados.',
    },
    {
      termino: 'dependencia-verdadera',
      vinculo: 'es-un',
      explicacion: 'El segundo acceso usa un registro que ha escrito el primero.',
    },
  ],
  citas: [
    { recurso: 'sarkar-sewell-2011-power', lugar: 'p. 3' },
    { recurso: 'riscv-2026-isa-spec', lugar: 'p. 592' },
    { recurso: 'linux-2026-lkmm-explanation', lugar: '«DEPENDENCY RELATIONS: data, addr, and ctrl»' },
  ],
});
