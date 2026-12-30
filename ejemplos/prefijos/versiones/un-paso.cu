#include <cuda/atomic>
#include "bloque.h"
#include "trozo.h"

// region: ficha
using Ficha = unsigned long long;
constexpr unsigned VACIA = 0, SUMA = 1, PREFIJO = 2;

__device__ void publicar(Ficha &ficha, unsigned bandera, int valor) {
    cuda::atomic_ref<Ficha> ref(ficha);
    ref.store(Ficha(bandera) << 32 | unsigned(valor), cuda::memory_order_relaxed);
}

__device__ Ficha esperar(Ficha &ficha) {
    cuda::atomic_ref<Ficha> ref(ficha);
    Ficha leida;
    do leida = ref.load(cuda::memory_order_relaxed);
    while (leida >> 32 == VACIA);
    return leida;
}
// endregion

// region: mirar-atras
__device__ int mirar_atras(Ficha *fichas, int trozo, int suma) {
    publicar(fichas[trozo], SUMA, suma);
    int antes = 0;
    for (int otro = trozo - 1; otro >= 0; otro--) {
        Ficha leida = esperar(fichas[otro]);
        antes += int(leida);
        if (leida >> 32 == PREFIJO) break;
    }
    publicar(fichas[trozo], PREFIJO, antes + suma);
    return antes;
}
// endregion

// region: kernel
__global__ void un_paso(const int *datos, int *salida, Ficha *fichas, int *turno) {
    __shared__ int warps[32], trozo, base;
    if (threadIdx.x == 0) trozo = atomicAdd(turno, 1);
    __syncthreads();
    int x[POR_HILO];
    leer(datos, trozo, x);
    int mia = sumar(x);
    int antes = prefijos_del_bloque(mia, warps);
    if (threadIdx.x == HILOS - 1) base = mirar_atras(fichas, trozo, antes + mia);
    __syncthreads();
    recorrer(x, base + antes);
    escribir(salida, trozo, x);
}
// endregion
