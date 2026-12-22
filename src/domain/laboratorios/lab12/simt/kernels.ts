/** Los kernels que trae la mesa. Son CUDA corriente: se compilan tal cual con nvcc. */

const NUMERAR = `__global__ void numerar(int *quien) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  quien[i] = i;
}`;

const CUADRADOS = `__global__ void cuadrados(int *a, int *b) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  int x = a[i];
  b[i] = x * x;
}`;

// Las divisiones hacen falta: si las ramas son cortas, nvcc quita el salto y todos calculan las dos.
const POR_CARRIL = `__global__ void pares(int *a, int *b) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  int x = a[i];
  if (i % 2 == 0) {
    x = x * 3;
    x = x / (i + 3);
    x = x + 1;
  } else {
    x = x - 5;
    x = x % (i + 7);
    x = x * 7;
  }
  b[i] = x;
}`;

const POR_WARP = POR_CARRIL.replace('void pares', 'void mitades').replace('i % 2 == 0', 'i / 32 % 2 == 0');

const VUELTAS = `__global__ void vueltas(int *a, int *b) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  int suma = 0;
  int n = a[i];
  for (int k = 0; k < n; k++) {
    suma += k * k;
  }
  b[i] = suma;
}`;

const COLLATZ = `__global__ void collatz(int *a, int *b) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  int x = a[i] + 1;
  int pasos = 0;
  while (x != 1) {
    if (x % 2 == 0) {
      x = x / 2;
    } else {
      x = 3 * x + 1;
    }
    pasos++;
  }
  b[i] = pasos;
}`;

const BUSCAR = `__global__ void buscar(int *a, int *b) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  b[i] = 0;
  for (int k = 2; k < 8; k++) {
    if (a[i] % k == 0) {
      b[i] = k;
      return;
    }
  }
  b[i] = -1;
}`;

const REDUCIR = `__global__ void sumar(int *a, int *total) {
  __shared__ int m[32];
  int i = threadIdx.x;
  m[i] = a[i];
  __syncthreads();
  for (int s = 16; s > 0; s /= 2) {
    if (i < s) {
      m[i] += m[i + s];
    }
    __syncthreads();
  }
  if (i == 0) {
    total[0] = m[0];
  }
}`;

// Los dos lados se esperan: con pila no acaba, se empiece por la rama que se empiece.
const RELEVO = `__global__ void relevo(volatile int *paso, int *dato) {
  int i = threadIdx.x;
  if (i == 0) {
    while (paso[0] == 0) {
    }
    paso[1] = 1;
  } else {
    paso[0] = 1;
    while (paso[1] == 0) {
    }
  }
  dato[i] = 7;
}`;

const CADENA = `__global__ void cadena(int *siguiente, int *fin) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  int p = i;
  for (int k = 0; k < 4; k++) {
    p = siguiente[p];
  }
  fin[i] = p;
}`;

export const KERNELS = {
  numerar: NUMERAR,
  cuadrados: CUADRADOS,
  pares: POR_CARRIL,
  mitades: POR_WARP,
  vueltas: VUELTAS,
  collatz: COLLATZ,
  buscar: BUSCAR,
  sumar: REDUCIR,
  relevo: RELEVO,
  cadena: CADENA,
} as const;

export type IdKernel = keyof typeof KERNELS;
