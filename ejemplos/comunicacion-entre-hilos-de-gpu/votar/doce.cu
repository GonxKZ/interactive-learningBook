#include <cstdio>

/** Tiene a cada carril ocupado un rato distinto. */
__device__ void entretener(int *casilla) {
#ifndef SIN_ENTRETENER
    for (int vuelta = 0; vuelta <= threadIdx.x % 4; ++vuelta) atomicAdd(casilla, 1);
#endif
}

// region: dentro
/** Los doce primeros carriles suman sus números. */
__global__ void suma_doce(int *casilla, unsigned *mascaras, int *sumas) {
    int carril = threadIdx.x;
    if (carril < 12) {
        entretener(casilla);
        unsigned quienes = __activemask();
        sumas[carril] = __reduce_add_sync(quienes, carril);
        mascaras[carril] = quienes;
    }
}
// endregion

// region: antes
__global__ void suma_doce_bien(int *casilla, unsigned *mascaras, int *sumas) {
    int carril = threadIdx.x;
    unsigned quienes = __ballot_sync(0xffffffff, carril < 12);
    if (carril < 12) {
        entretener(casilla);
        sumas[carril] = __reduce_add_sync(quienes, carril);
        mascaras[carril] = quienes;
    }
}
// endregion

int main() {
    int *casilla, *sumas, s[12];
    unsigned m[12], *mascaras;
    cudaMalloc(&casilla, 4);
    cudaMemset(casilla, 0, 4);
    cudaMalloc(&mascaras, sizeof m);
    cudaMalloc(&sumas, sizeof s);
#ifdef BIEN
    suma_doce_bien<<<1, 32>>>(casilla, mascaras, sumas);
#else
    suma_doce<<<1, 32>>>(casilla, mascaras, sumas);
#endif
    cudaMemcpy(m, mascaras, sizeof m, cudaMemcpyDeviceToHost);
    cudaMemcpy(s, sumas, sizeof s, cudaMemcpyDeviceToHost);
    std::printf("carril   con quiénes suma   total\n");
    for (int i = 0; i < 12; ++i) {
        std::printf("%6d     ", i);
        for (int b = 11; b >= 0; --b) std::printf("%u", m[i] >> b & 1);
        std::printf("%10d\n", s[i]);
    }
}
