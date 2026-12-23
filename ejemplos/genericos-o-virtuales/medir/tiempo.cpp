#include "llenar.hpp"
#include <algorithm>
#include <chrono>
#include <cstdio>
#include <print>
#include <string_view>
#include <typeinfo>

void juntar(con_virtual::Lista& lista) {
    std::ranges::stable_sort(lista, [](auto const& a, auto const& b) {
        auto const &x = *a, &y = *b;
        return typeid(x).before(typeid(y));
    });
}

template <typename Lista>
double mejor_de(int veces, double (*sumar)(Lista const&),
                void (*preparar)(Lista&) = nullptr) {
    Lista lista;
    llenar(lista);
    if (preparar) preparar(lista);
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

int main(int cuantos, char* argumentos[]) {
    std::string_view que = cuantos > 1 ? argumentos[1] : "todas";
    if (que == "plantilla") mejor_de(1, con_plantilla::sumar);
    if (que == "variant") mejor_de(1, con_variant::sumar);
    if (que == "virtual") mejor_de(1, con_virtual::sumar);
    if (que == "juntas") mejor_de(1, con_virtual::sumar, juntar);
    if (que != "todas") return 0;

    double plantilla = mejor_de(20, con_plantilla::sumar);
    std::println("plantilla 1.0");
    std::println("variant   {:.1f}",
                 mejor_de(20, con_variant::sumar) / plantilla);
    std::println("virtual   {:.1f}",
                 mejor_de(20, con_virtual::sumar) / plantilla);
    std::println("juntas    {:.1f}",
                 mejor_de(20, con_virtual::sumar, juntar) / plantilla);
}
