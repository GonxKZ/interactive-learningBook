#include <cstdio>
#include <string>

#include "montes.hpp"
#include "todos.hpp"

int main() {
    std::vector<Arista> aristas;
    for (const Tramo& t : TRAMOS) aristas.push_back({t.de, t.a, t.gasto()});
    std::printf("%-12s", "");
    for (const char* n : NOMBRES) std::printf("%8s", n);
    std::printf("\n%-12s", "potencial");
    for (const int x : potenciales(CUANTOS, aristas)) std::printf("%8d", x);
    std::printf("\n\n%-12s\n", "de / a");
    const auto cuesta = todos(CUANTOS, aristas);
    for (int v = 0; v < CUANTOS; ++v) {
        std::printf("%-12s", NOMBRES[v]);
        for (const int x : cuesta[v]) std::printf("%8s", x == NUNCA ? "-" : std::to_string(x).c_str());
        std::puts("");
    }
}
