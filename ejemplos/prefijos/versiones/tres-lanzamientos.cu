#include "bloque.h"
#include "trozo.h"

// region: kernels
__global__ void sumar_trozos(const int *datos, int *sumas) {
    __shared__ int warps[32];
    int x[POR_HILO];
    leer(datos, blockIdx.x, x);
    int mia = sumar(x);
    int antes = prefijos_del_bloque(mia, warps);
    if (threadIdx.x == HILOS - 1) sumas[blockIdx.x] = antes + mia;
}

__global__ void prefijos_de_las_sumas(int *sumas, int cuantas) {
    __shared__ int warps[32];
    int por_hilo = (cuantas + blockDim.x - 1) / blockDim.x, primera = threadIdx.x * por_hilo;
    int ultima = min(primera + por_hilo, cuantas), mia = 0;
    for (int i = primera; i < ultima; i++) mia += sumas[i];
    int corre = prefijos_del_bloque(mia, warps);
    for (int i = primera; i < ultima; i++) {
        int suya = sumas[i];
        sumas[i] = corre;
        corre += suya;
    }
}

__global__ void recorrer_trozos(const int *datos, const int *sumas, int *salida) {
    __shared__ int warps[32];
    int x[POR_HILO];
    leer(datos, blockIdx.x, x);
    int antes = prefijos_del_bloque(sumar(x), warps);
    recorrer(x, sumas[blockIdx.x] + antes);
    escribir(salida, blockIdx.x, x);
}
// endregion
