#include <set>

#include "banco.cuh"
#include "kernels.cuh"

constexpr int N = 8192, LADO = 128;

// region: cuenta
// GB/s de «memoria-global-de-gpu/alineacion», leyendo líneas enteras, dos
// sectores juntos o uno solo.
constexpr double ENTERAS = 248, DE_DOS_EN_DOS = 157, SUELTOS = 80;

/** Lo que hay que traer de la DRAM si los bloques que corren a la vez comparten
    cada tesela, y los siguientes la tienen que volver a pedir. */
struct Trafico {
    double de_a = 0, de_b = 0;  // en GB

    /** B llega en líneas enteras. A, a trozos de un sector o de dos. */
    double milisegundos(double velocidad_de_a) const {
        return 1000 * (de_a / velocidad_de_a + de_b / ENTERAS);
    }
};

Trafico contar(int grupo, int a_la_vez) {
    const int por_lado = N / LADO, bloques = por_lado * por_lado;
    const double panel = 2e-9 * N * LADO;  // 128 filas de A o columnas de B
    Trafico total;
    for (int primero = 0; primero < bloques; primero += a_la_vez) {
        std::set<int> filas, columnas;
        for (int b = primero; b < std::min(primero + a_la_vez, bloques); b++) {
            const auto [fila, columna] = sitio(b, por_lado, por_lado, grupo);
            filas.insert(fila);
            columnas.insert(columna);
        }
        total.de_a += panel * filas.size();
        total.de_b += panel * columnas.size();
    }
    return total;
}
// endregion

template <Forma F>
int bloques_a_la_vez() {
    int en_un_sm, sm;
    cudaOccupancyMaxActiveBlocksPerMultiprocessor(&en_un_sm, producto<F, Identidad>, HILOS_DE<F>, 0);
    cudaDeviceGetAttribute(&sm, cudaDevAttrMultiProcessorCount, 0);
    return en_un_sm * sm;
}

int main() {
    constexpr Forma TRAMO_16{128, 128, 16, 2}, TRAMO_32{128, 128, 32, 2};
    constexpr int GRUPOS[] = {1, 2, 4, 8, 16, 32, 64};
    Banco banco(N);
    std::vector<Version> versiones;
    for (int grupo : GRUPOS) {
        versiones.push_back({"", [&banco, grupo] { lanzar<TRAMO_16>(N, grupo, banco.A, banco.B, banco.C); }});
        versiones.push_back({"", [&banco, grupo] { lanzar<TRAMO_32>(N, grupo, banco.A, banco.B, banco.C); }});
    }
    medir(banco, versiones, 25);

    const int a_la_vez = bloques_a_la_vez<TRAMO_16>();
    std::printf("caben %d bloques a la vez con tramos de 16, y %d con tramos de 32\n\n", a_la_vez,
                bloques_a_la_vez<TRAMO_32>());
    std::printf("%6s %9s %9s | %21s | %21s\n", "", "", "", "tramos de 16", "tramos de 32");
    std::printf("%6s %9s %9s | %10s %10s | %10s %10s\n", "grupo", "GB de A", "GB de B", "memoria", "medido", "memoria",
                "medido");
    for (size_t i = 0; i < std::size(GRUPOS); i++) {
        const Trafico t = contar(GRUPOS[i], a_la_vez);
        std::printf("%6d %9.1f %9.1f | %7.1f ms %7.1f ms | %7.1f ms %7.1f ms\n", GRUPOS[i], t.de_a, t.de_b,
                    t.milisegundos(SUELTOS), versiones[2 * i].ms, t.milisegundos(DE_DOS_EN_DOS),
                    versiones[2 * i + 1].ms);
    }
}
