#include <cub/cub.cuh>
#include <cstdio>

int main() {
    std::printf("MiB de más que pide CUB para ordenar\n%-8s %14s %22s %16s\n", "claves", "las claves",
                "con la entrada intacta", "dando los dos");
    for (int potencia : {24, 26, 28}) {
        const int cuantas = 1 << potencia;
        // region: pedir
        size_t intacta, con_los_dos;
        unsigned *claves = nullptr, *salida = nullptr;
        cub::DeviceRadixSort::SortKeys(nullptr, intacta, claves, salida, cuantas);
        cub::DoubleBuffer<unsigned> los_dos(claves, salida);
        cub::DeviceRadixSort::SortKeys(nullptr, con_los_dos, los_dos, cuantas);
        // endregion
        std::printf("2^%-6d %14.0f %22.1f %16.1f\n", potencia, cuantas / 262144.0, intacta / 1048576.0,
                    con_los_dos / 1048576.0);
    }
}
