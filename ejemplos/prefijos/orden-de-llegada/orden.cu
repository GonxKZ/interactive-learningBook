#include <cstdio>
#include <cuda/atomic>

using Ficha = unsigned long long;
constexpr unsigned VACIA = 0, SUMA = 1, PREFIJO = 2;
constexpr int TROZOS = 4096, PACIENCIA = 20000;

__device__ void publicar(Ficha &ficha, unsigned bandera, int valor) {
    cuda::atomic_ref<Ficha>(ficha).store(Ficha(bandera) << 32 | unsigned(valor), cuda::memory_order_relaxed);
}

// region: con-paciencia
__device__ Ficha esperar(Ficha &ficha, int *rendidos) {
    for (int intento = 0; intento < PACIENCIA; intento++) {
        Ficha leida = cuda::atomic_ref<Ficha>(ficha).load(cuda::memory_order_relaxed);
        if (leida >> 32 != VACIA) return leida;
    }
    atomicAdd(rendidos, 1);
    return Ficha(PREFIJO) << 32;  // se cansa y sigue, con un cero inventado
}
// endregion

// region: repartos
enum Reparto { DE_FRENTE, AL_REVES, CON_TURNO };

__device__ int elegir_trozo(Reparto reparto, int *turno) {
    switch (reparto) {
    case DE_FRENTE: return blockIdx.x;
    case AL_REVES: return TROZOS - 1 - blockIdx.x;
    default: return atomicAdd(turno, 1);
    }
}
// endregion

__global__ void mirar_atras(Reparto reparto, Ficha *fichas, int *turno, int *rendidos, int *prefijos) {
    if (threadIdx.x != 0) return;
    int trozo = elegir_trozo(reparto, turno), suma = trozo % 10, antes = 0;
    publicar(fichas[trozo], SUMA, suma);
    for (int otro = trozo - 1; otro >= 0; otro--) {
        Ficha leida = esperar(fichas[otro], rendidos);
        antes += int(leida);
        if (leida >> 32 == PREFIJO) break;
    }
    publicar(fichas[trozo], PREFIJO, antes + suma);
    prefijos[trozo] = antes;
}

int main() {
    Ficha *fichas;
    int *turno, *rendidos, *prefijos, cuantos, leidos[TROZOS];
    cudaMalloc(&fichas, TROZOS * sizeof(Ficha));
    cudaMalloc(&turno, sizeof(int));
    cudaMalloc(&rendidos, sizeof(int));
    cudaMalloc(&prefijos, sizeof(leidos));
    const char *nombres[] = {"cada bloque, su numero", "al reves", "con turno"};
    for (Reparto reparto : {DE_FRENTE, AL_REVES, CON_TURNO}) {
        cudaMemset(fichas, 0, TROZOS * sizeof(Ficha));
        cudaMemset(turno, 0, sizeof(int));
        cudaMemset(rendidos, 0, sizeof(int));
        mirar_atras<<<TROZOS, 256>>>(reparto, fichas, turno, rendidos, prefijos);
        cudaMemcpy(&cuantos, rendidos, sizeof(int), cudaMemcpyDeviceToHost);
        cudaMemcpy(leidos, prefijos, sizeof(leidos), cudaMemcpyDeviceToHost);
        int bien = 0;
        for (int i = 0, corre = 0; i < TROZOS; corre += i++ % 10) bien += leidos[i] == corre;
        std::printf("%-24s %4d se cansan de esperar, %4d prefijos bien\n", nombres[reparto], cuantos, bien);
    }
}
