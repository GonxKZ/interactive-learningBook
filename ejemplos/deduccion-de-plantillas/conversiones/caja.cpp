#include <print>
#include <string>

template <typename T>
struct Caja {
    T dentro;
    Caja(T x) : dentro{x} {}
};

struct Hucha : Caja<int> {
    Hucha() : Caja<int>{100} {}
};

template <typename T>
void abrir(Caja<T> caja) { std::println("{}", caja.dentro); }

template <typename T>
void repetir(T x, std::string separador) { std::println("{}{}{}", x, separador, x); }

template <typename T>
void mirar(T const* p) { std::println("{}", *p); }

int main() {
    abrir(Hucha{});
    abrir<int>(5);
    repetir(5, " y ");
    int n = 7;
    mirar(&n);
#ifdef CINCO
    abrir(5);
#endif
}
