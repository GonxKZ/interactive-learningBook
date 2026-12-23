#include "medir.hpp"
#include "repetidos.hpp"
#include <algorithm>
#include <cstdio>

// region: gratis
bool siempre(Tabla&, int) { return true; }
long sin_preguntar() { return sumar_sin_repetir<Tabla, siempre>(); }
// endregion

int main() {
    fijar();
    preparar();
    std::vector versiones = {con_lista, con_tabla, sin_preguntar};
    std::vector<double> tardan[3];
    std::mt19937 azar(2);
    for (int medida = 0; medida < 600; medida++) {
        int cual = azar() % 3;
        auto antes = ciclos();
        usar(versiones[cual]());
        tardan[cual].push_back(double(ciclos() - antes) / 20'000);
    }
    const char* nombres[] = {"lista", "tabla", "sin preguntar"};
    std::printf("%-15s %8s\n", "", "ciclos por número");
    for (int cual = 0; cual < 3; cual++) {
        auto& estas = tardan[cual];
        std::ranges::sort(estas);
        double mediana = estas[estas.size() / 2];
        std::printf("%-15s %8.0f\n", nombres[cual], mediana);
    }
}
