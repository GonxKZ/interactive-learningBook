import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'caja-de-arena-de-subclase',
  nombre: 'caja de arena de subclase',
  ingles: 'subclass sandbox',
  variantes: ['subclass sandbox', 'cajas de arena de subclase'],
  necesidad:
    'Hay muchas clases que hacen cosas parecidas, y cada una llama por su cuenta al sonido, a los gráficos y a la física. Cualquier cambio en uno de los tres llega a todas.',
  definicion:
    'Clase base con una función abstracta que cada subclase escribe, y un grupo de funciones protegidas con todo lo que esa función puede hacer. Las subclases no hablan con nadie más.',
  frontera:
    'El acoplamiento no se va. Se junta todo en la base, que crece con cada cosa nueva que necesite una subclase, y cambiarla afecta a todas.',
  falsosAmigos: [
    {
      palabra: 'sandbox',
      idioma: 'en',
      aclaracion:
        'En seguridad es un sitio cerrado para ejecutar código del que no se fía uno. Aquí no cierra nada, y una subclase puede incluir lo que quiera.',
    },
  ],
  lenguajes: {
    c: { como: 'Se le pasa a cada función un `struct` con punteros a lo que puede usar.' },
    cpp: {
      como: 'Una función virtual pura, y las demás, `protected` y sin `virtual`.',
      codigo: 'class Iman final : public Herramienta {\n    void usa() override { suena("golpe", 1); }\n};',
    },
    java: { como: 'Una clase abstracta con métodos `protected final`.' },
    python: { como: 'Se hace por acuerdo, con un guion bajo delante de los nombres.' },
    rust: {
      como: 'No hay subclases. La función recibe un `&mut Contexto` con las operaciones.',
      codigo: 'fn usa(&mut self, juego: &mut Contexto);',
    },
    cuda: { como: 'No se usa. En la GPU se evitan las funciones virtuales.' },
  },
  vecinos: [
    {
      termino: 'interfaz',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una interfaz dice qué tiene que escribir la subclase. La caja de arena dice además con qué, y se lo da hecho.',
    },
    {
      termino: 'herencia',
      vinculo: 'presupone',
      explicacion: 'Las operaciones llegan a la subclase porque hereda de la base.',
    },
  ],
  citas: [{ recurso: '15_lib_2014_nystrom_gpp_subclass_sandbox', lugar: '«The Pattern»' }],
});
