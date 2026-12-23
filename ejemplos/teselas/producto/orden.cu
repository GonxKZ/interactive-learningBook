#include "banco.cuh"
#include "kernels.cuh"

constexpr Forma FORMA{128, 128, 16, 2};

int main() {
    std::printf("%22s %14s %14s %14s\n", "", "n = 4096", "n = 8192", "n = 16384");
    const int grupos[] = {1, 2, 4, 8, 16, 32, 64};
    std::vector<std::vector<Version>> medidas;
    for (int n : {4096, 8192, 16384}) {
        Banco banco(n);
        std::vector<Version> versiones;
        for (int grupo : grupos)
            versiones.push_back({"", [&banco, grupo] { lanzar<FORMA>(banco.n, grupo, banco.A, banco.B, banco.C); }});
        versiones.push_back({"", [&banco] { banco.con_cublas(banco.C); }});
        medir(banco, versiones, n == 4096 ? 30 : n == 8192 ? 12 : 4);

        // Todos los órdenes tienen que dar los mismos bits.
        float *otra;
        comprobar(cudaMalloc(&otra, 4 * size_t(n) * n) == cudaSuccess, "la memoria de la GPU");
        lanzar<FORMA>(n, 1, banco.A, banco.B, otra);
        for (int grupo : grupos) {
            lanzar<FORMA>(n, grupo, banco.A, banco.B, banco.C);
            comprobar(banco.distintos(otra) == 0, "dos ordenes no dan lo mismo");
        }
        cudaFree(otra);
        medidas.push_back(versiones);
    }
    for (size_t i = 0; i < medidas[0].size(); i++) {
        char nombre[40] = "cuBLAS";
        if (i == 0) std::snprintf(nombre, sizeof nombre, "fila a fila");
        else if (i < std::size(grupos)) std::snprintf(nombre, sizeof nombre, "en grupos de %d filas", grupos[i]);
        std::printf("%-22s", nombre);
        for (const auto &de_un_lado : medidas) std::printf(" %11.1f ms", de_un_lado[i].ms);
        std::printf("\n");
    }
}
