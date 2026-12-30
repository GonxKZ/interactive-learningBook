#include <cstdio>

// region: kernel
__device__ int leer(const int *p) {
    int v;
    asm volatile("ld.global.u32 %0, [%1];" : "=r"(v) : "l"(p));  // una carga corriente, que el compilador no puede quitar
    return v;
}

// Dos bloques, cada uno en su SM. El 0 lee el dato, espera a que el otro lo cambie y lo vuelve a leer.
__global__ void mirar(int *dato, int *turno, int *visto) {
    if (blockIdx.x == 0) {
        visto[0] = leer(dato);
        atomicExch(turno, 1);
        while (atomicAdd(turno, 0) != 2) {}
        visto[1] = leer(dato);
        __threadfence();
        visto[2] = leer(dato);
        visto[3] = atomicAdd(dato, 0);
    } else {
        while (atomicAdd(turno, 0) != 1) {}
        *dato = 7;
        __threadfence();
        atomicExch(turno, 2);
    }
}
// endregion

int main() {
    int *dato, *turno, *visto, suyos[4], veces[4] = {};
    cudaMalloc(&dato, 128);
    cudaMalloc(&turno, 128);
    cudaMalloc(&visto, 128);
    const int INTENTOS = 1000;
    for (int k = 0; k < INTENTOS; ++k) {
        cudaMemset(dato, 0, 128);
        cudaMemset(turno, 0, 128);
        mirar<<<2, 1>>>(dato, turno, visto);
        cudaMemcpy(suyos, visto, sizeof suyos, cudaMemcpyDeviceToHost);
        for (int v = 0; v < 4; ++v) veces[v] += suyos[v] == 7;
    }
    const char *cuando[] = {"antes de que lo cambien", "despues, otra carga igual", "despues de un __threadfence()",
                            "despues, con un atomico"};
    std::printf("el lector ve el 7                 veces de %d\n", INTENTOS);
    for (int v = 0; v < 4; ++v) std::printf("%-32s %d\n", cuando[v], veces[v]);
}
