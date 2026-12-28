#include <print>
#include <concepts>
#include <utility>

namespace geo {
struct Mapa {
    int hojas = 0;
    Mapa(int n) : hojas(n) {}
    Mapa(Mapa&& otro) : hojas(otro.hojas) { std::print("mudanza "); }
    Mapa& operator=(Mapa&& otro) {
        hojas = otro.hojas;
        std::print("mudanza ");
        return *this;
    }
};
void swap(Mapa& a, Mapa& b) {
    std::print("geo::swap");
    std::swap(a.hojas, b.hojas);
}
}

template <typename T>
void con_apellido(T& a, T& b) { std::swap(a, b); }

template <typename T>
void en_dos_pasos(T& a, T& b) {
    using std::swap;
    swap(a, b);
}

template <typename T>
void con_ranges(T& a, T& b) { std::ranges::swap(a, b); }

int main() {
    geo::Mapa a{1}, b{2};
    con_apellido(a, b);
    std::println("");
    en_dos_pasos(a, b);
    std::println("");
    con_ranges(a, b);
    std::println("");

    int m = 7, n = 9;
    en_dos_pasos(m, n);
    std::println("{} {}", m, n);
#ifdef SOLO_ADL
    swap(m, n);
#endif
}
