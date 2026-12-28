#include "banco.cuh"
#include "a_mano.cuh"
#include "kernels.cuh"

constexpr Forma FORMA{128, 128, 16, 2};

__global__ void rectificar(float *C, size_t cuantos) {
    const size_t i = size_t(blockIdx.x) * blockDim.x + threadIdx.x;
    if (i < cuantos) C[i] = Rectificar{}(C[i]);
}

int main(int argc, char **argv) {
    const bool fundir = argc > 1;
    const int n = 4096;
    const size_t numeros = size_t(n) * n;
    Banco banco(n);
    const auto [_, A, B, C, cublas, antes, despues] = banco;
    float *otra;
    cudaMalloc(&otra, 4 * numeros);
    auto segunda_pasada = [&] { rectificar<<<numeros / 256, 256>>>(C, numeros); };

    std::vector<Version> versiones;
    if (fundir)
        versiones = {
            {"cuBLAS, y luego rectificar", [&] { banco.con_cublas(C), segunda_pasada(); }},
            {"con teselas, y luego rectificar", [&] { lanzar<FORMA>(n, 1, A, B, C), segunda_pasada(); }},
            {"con teselas, rectificando dentro", [&] { lanzar<FORMA, Rectificar>(n, 1, A, B, C); }},
        };
    else
        versiones = {
            {"a mano", [&] { a_mano<<<dim3(n / 128, n / 128), 128>>>(n, A, B, C); }},
            {"con teselas", [&] { lanzar<FORMA>(n, 1, A, B, C); }},
            {"cuBLAS", [&] { banco.con_cublas(C); }},
        };
    medir(banco, versiones, 60);
    for (const Version &v : versiones) std::printf("%-34s %5.2f ms\n", v.nombre, v.ms);

    // Las dos maneras tienen que dar los mismos bits.
    if (fundir) {
        lanzar<FORMA, Rectificar>(n, 1, A, B, C);
        lanzar<FORMA>(n, 1, A, B, otra);
        rectificar<<<numeros / 256, 256>>>(otra, numeros);
    } else {
        a_mano<<<dim3(n / 128, n / 128), 128>>>(n, A, B, C);
        lanzar<FORMA>(n, 1, A, B, otra);
    }
    std::printf("\nresultados distintos entre %s: %u\n", fundir ? "las dos ultimas" : "las dos primeras",
                banco.distintos(otra));
}
