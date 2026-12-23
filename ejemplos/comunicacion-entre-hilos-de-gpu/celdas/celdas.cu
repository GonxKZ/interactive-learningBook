#include "kernels.cu"
#include "medir.h"
#include <cstdio>
#include <cstring>
#include <vector>

const int CUANTAS = 1 << 26, CELDAS = 256;

int main() {
    std::vector<unsigned char> celda(CUANTAS);
    unsigned char *en_gpu;
    int *cuenta;
    cudaMalloc(&en_gpu, CUANTAS);
    cudaMalloc(&cuenta, CELDAS * 4);
    std::printf("%d partículas, 256 celdas\n", CUANTAS);
    std::printf("\n%-30s%9s%9s%9s\n", "partículas en la celda 0", "directo", "iguales", "copia");
    for (int porcentaje : {0, 25, 50, 90, 100}) {
        int buena[CELDAS] = {}, salida[CELDAS];
        unsigned semilla = 1;
        for (auto &c : celda) {
            semilla = semilla * 1664525 + 1013904223;
            c = (semilla >> 8) % 100 < unsigned(porcentaje) ? 0 : semilla >> 24;
            ++buena[c];
        }
        cudaMemcpy(en_gpu, celda.data(), CUANTAS, cudaMemcpyHostToDevice);
        bool bien = true;
        auto probar = [&](auto lanzar) {
            float ms = medir([&] { cudaMemset(cuenta, 0, CELDAS * 4); lanzar(); });
            cudaMemcpy(salida, cuenta, CELDAS * 4, cudaMemcpyDeviceToHost);
            bien = bien && std::memcmp(buena, salida, sizeof buena) == 0;
            std::printf("%6.1f ms", ms);
        };
        char fila[32];
        std::snprintf(fila, sizeof fila, porcentaje ? "%d %% más las que tocan" : "las que tocan, 1 de cada 256", porcentaje);
        std::printf("%-30s", fila);
        probar([&] { directo<<<CUANTAS / 256, 256>>>(en_gpu, cuenta); });
        probar([&] { por_iguales<<<CUANTAS / 256, 256>>>(en_gpu, cuenta); });
        probar([&] { con_copia<CELDAS><<<216, 256>>>(en_gpu, cuenta, CUANTAS); });
        std::printf("%s\n", bien ? "" : "  MAL");
    }
}
