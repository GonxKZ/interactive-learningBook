#include "kernels.cu"
#include <algorithm>
#include <cstdio>
#include <vector>

const int BLOQUES = 1 << 18, HILOS = BLOQUES * 256;

int main() {
    int *contador, *turno, visto;
    cudaMalloc(&contador, 4);
    cudaMalloc(&turno, HILOS * 4);
    auto leer = [&] {
        cudaMemcpy(&visto, contador, 4, cudaMemcpyDeviceToHost);
        cudaMemset(contador, 0, 4);
        return visto;
    };
    leer();
    std::printf("%-26s%10d\n", "hilos que suman uno", HILOS);
    for (int vez = 0; vez < 4; ++vez) {
        a_mano<<<BLOQUES, 256>>>(contador);
        std::printf("%-26s%10d\n", vez ? "" : "con ++*contador", leer());
    }
    con_atomico<<<BLOQUES, 256>>>(contador);
    std::printf("%-26s%10d\n", "con atomicAdd", leer());
    con_referencia<<<BLOQUES, 256>>>(contador);
    std::printf("%-26s%10d\n", "con cuda::atomic_ref", leer());

    coge_turno<<<BLOQUES, 256>>>(contador, turno);
    std::vector<int> turnos(HILOS);
    cudaMemcpy(turnos.data(), turno, HILOS * 4L, cudaMemcpyDeviceToHost);
    std::sort(turnos.begin(), turnos.end());
    long repetidos = HILOS - (std::unique(turnos.begin(), turnos.end()) - turnos.begin());
    std::printf("%-26s%10ld\n", "turnos repetidos", repetidos);
}
