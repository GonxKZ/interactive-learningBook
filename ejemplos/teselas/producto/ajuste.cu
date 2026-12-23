#include <array>
#include <string>

#include "banco.cuh"
#include "kernels.cuh"

// region: configuraciones
constexpr std::array FORMAS{
    Forma{64, 64, 16, 1},  Forma{64, 64, 16, 2},   Forma{64, 64, 32, 1},
    Forma{64, 64, 32, 2},  Forma{64, 64, 64, 1},   Forma{64, 64, 64, 2},
    Forma{64, 128, 16, 1}, Forma{64, 128, 16, 2},  Forma{64, 128, 32, 1},
    Forma{64, 128, 32, 2}, Forma{64, 128, 64, 1},  Forma{64, 128, 64, 2},
    Forma{128, 64, 16, 1}, Forma{128, 64, 16, 2},  Forma{128, 64, 32, 1},
    Forma{128, 64, 32, 2}, Forma{128, 64, 64, 1},  Forma{128, 64, 64, 2},
    Forma{128, 128, 16, 1}, Forma{128, 128, 16, 2}, Forma{128, 128, 32, 1},
    Forma{128, 128, 32, 2}, Forma{128, 256, 16, 1}, Forma{128, 256, 16, 2},
    Forma{128, 256, 32, 1}, Forma{128, 256, 32, 2}};
constexpr int GRUPOS[] = {1, 2, 4, 8};
// endregion

struct Candidata {
    Forma forma;
    int grupo;
    void (*lanzar)(int, int, const half *, const half *, float *);
    float ms = 1e9f;
};

template <size_t... I>
std::vector<Candidata> todas(std::index_sequence<I...>) {
    std::vector<Candidata> salida;
    for (int grupo : GRUPOS) (salida.push_back({FORMAS[I], grupo, &lanzar<FORMAS[I]>}), ...);
    return salida;
}

/** Prueba cada configuración unas cuantas veces y las deja ordenadas, la más rápida primero. */
std::vector<Candidata> ajustar(const Banco &banco, int veces) {
    auto candidatas = todas(std::make_index_sequence<FORMAS.size()>{});
    for (int vez = 0; vez <= veces; vez++)
        for (Candidata &c : candidatas) {
            const float ms = banco.una_vez([&] { c.lanzar(banco.n, c.grupo, banco.A, banco.B, banco.C); });
            if (vez > 0) c.ms = std::min(c.ms, ms);
        }
    std::sort(candidatas.begin(), candidatas.end(), [](const auto &a, const auto &b) { return a.ms < b.ms; });
    comprobar(cudaGetLastError() == cudaSuccess, "un kernel");
    return candidatas;
}

std::string escrita(const Candidata &c) {
    char texto[60];
    std::snprintf(texto, sizeof texto, "%3d x %-3d  %4d %7d %6d", c.forma.alto, c.forma.ancho, c.forma.hondo,
                  c.forma.etapas, c.grupo);
    return texto;
}

int main() {
    std::printf("%6s  %9s %6s %7s %6s %9s %9s %11s\n", "n", "tesela", "tramo", "etapas", "grupo", "ms", "la peor",
                "la de 512");
    std::vector<Candidata> con_512;
    for (int n : {256, 512, 1024, 2048, 4096, 8192}) {
        Banco banco(n);
        const auto orden = ajustar(banco, n <= 1024 ? 60 : n <= 4096 ? 15 : 5);
        if (n == 512) con_512 = orden;
        std::printf("%6d  %s %9.3f %9.3f", n, escrita(orden.front()).c_str(), orden.front().ms, orden.back().ms);
        for (const Candidata &c : orden)
            if (!con_512.empty() && c.lanzar == con_512.front().lanzar && c.grupo == con_512.front().grupo)
                std::printf(" %11.3f", c.ms);
        std::printf("\n");
    }
}
