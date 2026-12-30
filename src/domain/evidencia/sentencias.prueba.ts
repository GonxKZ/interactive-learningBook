/** Los puntos son los que da nvcc 13.4 con «-lineinfo» para este mismo código. */
import { describe, expect, it } from 'vitest';
import { sentenciasDe } from './sentencias.ts';
import { textoDeTramo } from './trozo.ts';

const CODIGO = `template <typename T>
__global__
void casos(T* c,
           const T* p, int n) {
    int i = threadIdx.x; int j = p[i] > 0 ? 1 : p[i + n];
    /* año ñandú */ c[0] = p[j] * 2; c[1] = p[j + 1] * 3;
	c[2] = p[7];
    float4 v = {1.0f * i, 2.0f, 3.0f, // una llave; que no acaba nada
                4.0f * n};
    auto f = [&](int k) { return c[k] + v.y * k; };
    c[3] = f(i)
         + f(j);
    if (n > 3) { c[4] = 1; } else { c[5] = p[2]; }
    switch (n) {
        case 1: c[6] = p[3]; break;
        case 2:
            c[7] = p[4];
            break;
        default: c[8] = p[5];
    }
    do {
        c[9] += p[n];
        n--;
    } while (n > 0);
    #pragma unroll 4
    for (int k = 0; k < 64; ++k) c[k] += p[k];
    for (int k = 0; k < n; k++) {
        if (c[k] > 100.0f)
            c[k] = 0;
    }
    __syncthreads();
}
extern "C" __device__ __noinline__ float aparte(float x) { return x * x; }
__global__ void otra(float* c) { c[0] = aparte(c[1]); }
struct Cuadrado : Figura {
    float lado;
    __host__ __device__ Cuadrado(float l) : lado(l) {}
    __host__ __device__ float area() const override { return lado * lado; }
};
__global__ void construye(void *sitio) { new (sitio) Cuadrado(3); }
__device__ int cuenta = 3;
__constant__ float tabla[4] = {1, 2, 3, 4};
__global__ void lee(float* c) {
    __shared__ float s[8], t[8];
    char fin = '}';
    asm("mov.u32 %0, %%smid; // {" : "=r"(n));
}`;

const { delPunto, delSimbolo } = sentenciasDe(CODIGO);
const dice = (linea: number, columna: number, otros: readonly (readonly [number, number])[] = []): string => {
  const puntos = otros.map(([suya, col]) => ({ linea: suya, columna: col }));
  const tramo = delPunto({ linea, columna }, puntos);
  return tramo === null ? 'nada' : textoDeTramo(CODIGO, tramo);
};
const nombra = (simbolo: string): string => {
  const tramo = delSimbolo(simbolo);
  return tramo === null ? 'nada' : textoDeTramo(CODIGO, tramo);
};

describe('lo que nombra un punto', () => {
  it('es la sentencia que empieza ahí y lo que la siga en su línea, que no tiene punto propio', () => {
    expect(dice(5, 5)).toBe('int i = threadIdx.x; int j = p[i] > 0 ? 1 : p[i + n]');
    expect(dice(15, 9)).toBe('case 1: c[6] = p[3]; break');
    expect(dice(13, 5)).toBe('if (n > 3) { c[4] = 1; } else { c[5] = p[2]; }');
    expect(dice(31, 5)).toBe('__syncthreads()');
  });

  it('cuenta en bytes, y un tabulador es uno', () => {
    expect(dice(6, 24)).toBe('c[0] = p[j] * 2; c[1] = p[j + 1] * 3');
    expect(dice(7, 2)).toBe('c[2] = p[7]');
  });

  it('una sentencia de varias líneas va entera, y un comentario no la corta', () => {
    expect(dice(8, 5)).toContain('float4 v = {1.0f * i, 2.0f, 3.0f, // una llave');
    expect(dice(8, 5).endsWith('4.0f * n}')).toBe(true);
    expect(dice(11, 5)).toBe('c[3] = f(i)\n         + f(j)');
  });

  it('dentro de una cuenta partida, la parte de esa línea', () => {
    expect(dice(9, 17)).toBe('4.0f * n');
    expect(dice(12, 12)).toBe('f(j)');
    expect(dice(24, 14)).toBe('n > 0');
  });

  it('de lo que gobierna otras líneas, la cabecera', () => {
    expect(dice(28, 9)).toBe('if (c[k] > 100.0f)');
    expect(dice(14, 5)).toBe('switch (n)');
    expect(dice(21, 5)).toBe('do');
    expect(dice(27, 5)).toBe('for (int k = 0; k < n; k++)');
    expect(dice(26, 5)).toBe('for (int k = 0; k < 64; ++k) c[k] += p[k]');
  });

  it('si algo de la línea tiene su propio punto, hasta ahí', () => {
    expect(dice(27, 5, [[27, 28]])).toBe('for (int k = 0; k < n');
    expect(dice(27, 28)).toBe('k++');
  });

  it('en la línea de una función, la columna 0 es la cabecera', () => {
    expect(dice(3, 0)).toBe('void casos(T* c,\n           const T* p, int n)');
    expect(dice(34, 0)).toBe('__global__ void otra(float* c)');
  });

  it('con la función en una línea, nvcc se equivoca de columna, y vale el cuerpo', () => {
    expect(dice(33, 55)).toBe('return x * x');
    expect(dice(34, 30)).toBe('c[0] = aparte(c[1])');
    expect(dice(38, 57)).toBe('return lado * lado');
    expect(dice(40, 30)).toBe('new (sitio) Cuadrado(3)');
    expect(dice(10, 17)).toBe('return c[k] + v.y * k');
  });

  it('un constructor sin cuerpo es su cabecera, con lo que da a sus campos', () => {
    expect(dice(37, 51)).toBe('__host__ __device__ Cuadrado(float l) : lado(l)');
  });

  it('donde acaba una función, su llave', () => {
    expect(dice(32, 1)).toBe('}');
    expect(dice(30, 5)).toBe('}');
  });

  it('la línea 0 no es ninguna, y una que no existe tampoco', () => {
    expect(dice(0, 5)).toBe('nada');
    expect(dice(400, 1)).toBe('nada');
    expect(dice(30, 40)).toBe('nada');
  });

  it('si la columna cae en mitad de una palabra no se sabe cuál es, y vale la línea', () => {
    expect(dice(7, 1)).toBe('c[2] = p[7]');
    expect(dice(31, 8)).toBe('__syncthreads()');
  });

  it('lo que va entre comillas no abre ni cierra nada', () => {
    expect(dice(45, 5)).toBe("char fin = '}'");
    expect(dice(46, 5)).toBe('asm("mov.u32 %0, %%smid; // {" : "=r"(n))');
  });
});

it('la comilla que separa los miles no es la de un carácter', () => {
  const codigo = `if (n < 20'000) y[i] = 1; else y[i] = 'b';
if (n < 0xFF'FF) y[i] = u8'}';
y[i] = 1'000'000;`;
  const { delPunto: suyo } = sentenciasDe(codigo);
  const enteras = [1, 2, 3].map((linea) => {
    const tramo = suyo({ linea, columna: 1 });
    return tramo === null ? 'nada' : textoDeTramo(codigo, tramo);
  });
  expect(enteras).toEqual(codigo.split('\n').map((linea) => linea.slice(0, -1)));
});

describe('dónde se declara un símbolo', () => {
  it('una variable global, con su valor', () => {
    expect(nombra('cuenta')).toBe('__device__ int cuenta = 3');
    expect(nombra('tabla')).toBe('__constant__ float tabla[4] = {1, 2, 3, 4}');
  });

  it('la de dentro de una función', () => {
    expect(nombra('_ZZ3leePfE1s')).toBe('__shared__ float s[8], t[8]');
    expect(nombra('_ZZ3leePfE1t_0')).toBe('__shared__ float s[8], t[8]');
  });

  it('de la tabla de una clase, la cabecera de la clase', () => {
    expect(nombra('_ZTV8Cuadrado')).toBe('struct Cuadrado : Figura');
  });

  it('lo que no está en el archivo, en ninguna parte', () => {
    expect(nombra('__cuda_sm3x_div_rn_noftz_f32_slowpath')).toBe('nada');
    expect(nombra('_ZTV7Circulo')).toBe('nada');
    expect(nombra('_ZZ3leePfE5nadie')).toBe('nada');
  });
});
