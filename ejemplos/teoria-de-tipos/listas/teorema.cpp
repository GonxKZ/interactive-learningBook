#include "listas.hpp"
#include <print>
#include <string_view>

using Lista = std::vector<int>;

// Todas las listas de hasta cuatro elementos hechas con 0, 1 y 2.
std::vector<Lista> todas() {
    std::vector<Lista> listas{{}};
    for (std::size_t i = 0; i < listas.size(); ++i)
        if (listas[i].size() < 4)
            for (int n : {0, 1, 2}) {
                Lista otra = listas[i];
                otra.push_back(n);
                listas.push_back(otra);
            }
    return listas;
}

Lista a_cada_uno(int (*a)(int), Lista v) {
    for (int& n : v) n = a(n);
    return v;
}

void probar(std::string_view nombre, Lista (*r)(Lista)) {
    int suma_uno = 0, cambia_signo = 0;
    for (Lista const& v : todas()) {
        auto mas = [](int n) { return n + 1; };
        auto menos = [](int n) { return -n; };
        suma_uno += a_cada_uno(mas, r(v)) == r(a_cada_uno(mas, v));
        cambia_signo += a_cada_uno(menos, r(v)) == r(a_cada_uno(menos, v));
    }
    std::println("{:<12} {:>4} {:>4}", nombre, suma_uno, cambia_signo);
}

int main() {
    std::println("{} listas     n+1   -n", todas().size());
    probar("al_reves", al_reves<int>);
    probar("sin_primero", sin_primero<int>);
    probar("ordenada", ordenada<int>);
    probar("solo_pares", solo_pares<int>);
}
