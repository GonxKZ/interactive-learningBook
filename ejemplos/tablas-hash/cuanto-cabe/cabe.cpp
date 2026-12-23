#include <cstdio>
#include <random>
#include <utility>
#include <vector>

constexpr int casillas = 1 << 15;  // en cada una de las dos tablas

struct Prueba {
    bool cabe;
    double por_clave;
};

// region: llenar
// Cada clave tiene dos casillas sacadas al azar, una en cada tabla.
Prueba llenar(int n, std::mt19937_64& azar) {
    std::uniform_int_distribution<int> casilla(0, casillas - 1);
    std::vector<int> suya[2] = {std::vector<int>(n), std::vector<int>(n)};
    std::vector<int> tabla[2] = {std::vector<int>(casillas, -1), std::vector<int>(casillas, -1)};
    long escrituras = 0;
    for (int nueva = 0; nueva < n; ++nueva) {
        suya[0][nueva] = casilla(azar);
        suya[1][nueva] = casilla(azar);
        int clave = nueva;
        for (int paso = 0; clave != -1; ++paso) {
            if (paso == 1000) return {false, 0};
            std::swap(clave, tabla[paso % 2][suya[paso % 2][clave]]);
            ++escrituras;
        }
    }
    return {true, double(escrituras) / n};
}
// endregion

int main() {
    std::puts("carga    de 200 intentos, caben    escrituras por clave si caben");
    for (int por_mil : {250, 400, 450, 480, 490, 500, 510, 520}) {
        std::mt19937_64 azar(2026);
        int caben = 0;
        double escrituras = 0;
        for (int vez = 0; vez < 200; ++vez) {
            const Prueba p = llenar(2 * casillas * por_mil / 1000, azar);
            caben += p.cabe;
            escrituras += p.por_clave;
        }
        std::printf("%.2f %20d", por_mil / 1000.0, caben);
        if (caben > 0) std::printf("%24.2f", escrituras / caben);
        std::puts("");
    }
}
