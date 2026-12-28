// Qué luz se vuelve a calcular cuando no da tiempo a calcularla toda.
#include <algorithm>
#include <print>
#include <vector>

constexpr int TROZOS = 4096, CABEN = 128;  // los que se rehacen por fotograma

struct Trozo {
    int usado = 0, hecho = 0;  // en qué fotograma
};

int main() {
    std::println("rehace {} de {} por fotograma y se usan 512", CABEN, TROZOS);
    for (const bool por_uso : {false, true}) {
        std::vector<Trozo> trozos(TROZOS);
        int turno = 0, peor = 0;
        long suma = 0, vistos = 0;
        for (int f = 1; f <= 600; ++f) {
            // La cámara gira despacio y va viendo otros 512.
            for (int k = 0; k < 512; ++k) trozos[static_cast<std::size_t>((4 * f + k) % TROZOS)].usado = f;
            if (por_uso) {
                // region: prioridad
                std::vector<Trozo*> cola;
                for (Trozo& t : trozos) cola.push_back(&t);
                std::ranges::partial_sort(
                    cola, cola.begin() + CABEN, std::greater{},
                    [](const Trozo* t) { return t->usado - t->hecho; });
                for (int k = 0; k < CABEN; ++k) cola[static_cast<std::size_t>(k)]->hecho = f;
                // endregion
            } else {
                for (int k = 0; k < CABEN; ++k) trozos[static_cast<std::size_t>(turno++ % TROZOS)].hecho = f;
            }
            if (f <= 100) continue;  // que se asiente
            for (int k = 0; k < 512; ++k) {
                const int edad = f - trozos[static_cast<std::size_t>((4 * f + k) % TROZOS)].hecho;
                suma += edad, ++vistos, peor = std::max(peor, edad);
            }
        }
        std::println("{:<18} la luz que se ve tiene {:4.1f} fotogramas de media y {} como mucho",
                     por_uso ? "por lo que se usa:" : "por turno:", static_cast<double>(suma) / static_cast<double>(vistos), peor);
    }
}
