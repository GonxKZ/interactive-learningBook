#include "llenar.hpp"
#include <algorithm>
#include <chrono>
#include <cstdlib>
#include <print>
#include <string_view>
#include <typeinfo>

void figuras_ordenadas(con_variant::Lista& lista) {
    llenar(lista);
    std::ranges::stable_sort(lista, {}, &con_variant::Figura::index);
}
void punteros_ordenados(con_virtual::Lista& lista) {
    llenar(lista);
    std::ranges::stable_sort(lista, [](auto const& a, auto const& b) {
        auto const &x = *a, &y = *b;
        return typeid(x).before(typeid(y));
    });
}
void pedidas_en_orden(con_virtual::Lista& lista) {
    lista.reserve(cuantas);
    for (unsigned clase = 0; clase < 3; ++clase)
        al_azar([&](unsigned que, double x, double y) {
            if (que == clase) meter(lista, que, x, y);
        });
}

template <typename Lista>
double mejor_de(int veces, void (*preparar)(Lista&),
                double (*sumar)(Lista const&)) {
    Lista lista;
    preparar(lista);
    double mejor = 1e9;
    for (int vez = 0; vez < veces; ++vez) {
        auto antes = std::chrono::steady_clock::now();
        double volatile total = sumar(lista);
        std::chrono::duration<double> tarda =
            std::chrono::steady_clock::now() - antes;
        mejor = std::min(mejor, tarda.count());
        (void)total;
    }
    return mejor;
}

int main(int, char* argumentos[]) {
    std::string_view que = argumentos[1];
    int n = std::atoi(argumentos[2]);
    double tarda = 0;
    if (que == "plantilla")
        tarda = mejor_de(n, llenar, con_plantilla::sumar);
    if (que == "variant") tarda = mejor_de(n, llenar, con_variant::sumar);
    if (que == "figuras_ordenadas")
        tarda = mejor_de(n, figuras_ordenadas, con_variant::sumar);
    if (que == "virtual") tarda = mejor_de(n, llenar, con_virtual::sumar);
    if (que == "punteros_ordenados")
        tarda = mejor_de(n, punteros_ordenados, con_virtual::sumar);
    if (que == "pedidas_en_orden")
        tarda = mejor_de(n, pedidas_en_orden, con_virtual::sumar);
    std::println("{} {}", que, tarda * 1e6);
}
