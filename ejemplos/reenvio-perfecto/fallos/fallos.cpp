#include <cstddef>
#include <print>
#include <utility>
#include <vector>

template <typename F, typename T>
void pasar(F f, T&& x) { f(std::forward<T>(x)); }

void contar(std::vector<int> const& v) { std::println("{} notas", v.size()); }
void mirar(int const* p) { std::println("{}", p == nullptr ? "nada" : "algo"); }
void aplicar(int (*f)(int)) { std::println("{}", f(7)); }
void leer(int const& n) { std::println("{}", n); }

int doble(int n) { return 2 * n; }
double doble(double n) { return 2 * n; }

struct Fecha {
    unsigned dia : 5;
    unsigned mes : 4;
};

int main() {
    Fecha hoy{23, 12};
    contar({7, 9, 4});
    mirar(0);
    aplicar(doble);
    leer(hoy.dia);

    pasar(contar, std::vector{7, 9, 4});
    pasar(mirar, nullptr);
    pasar(aplicar, static_cast<int (*)(int)>(doble));
    pasar(leer, +hoy.dia);
#ifdef LLAVES
    pasar(contar, {7, 9, 4});
#endif
#ifdef CERO
    pasar(mirar, 0);
#endif
#ifdef SOBRECARGADA
    pasar(aplicar, doble);
#endif
#ifdef BITS
    pasar(leer, hoy.dia);
#endif
}
