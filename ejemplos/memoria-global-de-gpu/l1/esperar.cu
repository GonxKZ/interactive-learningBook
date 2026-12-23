#include <cstdio>

const int VUELTAS = 1 << 20;

// region: kernel
__device__ int leer(const int *p) {
    int v;
    asm volatile("ld.global.u32 %0, [%1];" : "=r"(v) : "l"(p));
    return v;
}

// El bloque 0 espera a que el 1 levante la bandera. Se rinde al millón de vueltas.
template <bool CON_ATOMICO>
__global__ void esperar(int *bandera, int *listo, int *vueltas) {
    if (blockIdx.x == 0) {
        int k = 0;
        atomicExch(listo, leer(bandera) + 1);
        while (k < VUELTAS && (CON_ATOMICO ? atomicAdd(bandera, 0) : leer(bandera)) == 0) ++k;
        *vueltas = k;
    } else {
        while (atomicAdd(listo, 0) == 0) {}
        atomicExch(bandera, 1);
    }
}
// endregion

int main() {
    int *bandera, *listo, *vueltas, k;
    cudaMalloc(&bandera, 128);
    cudaMalloc(&listo, 128);
    cudaMalloc(&vueltas, 128);
    for (bool con_atomico : {false, true}) {
        cudaMemset(bandera, 0, 128);
        cudaMemset(listo, 0, 128);
        (con_atomico ? esperar<true> : esperar<false>)<<<2, 1>>>(bandera, listo, vueltas);
        cudaMemcpy(&k, vueltas, sizeof k, cudaMemcpyDeviceToHost);
        std::printf("%-22s %8d vueltas, %s\n", con_atomico ? "mirando con un atomico" : "con una carga", k,
                    k < VUELTAS ? "y ve la bandera" : "y se rinde");
    }
}
