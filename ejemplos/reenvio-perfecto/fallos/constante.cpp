#include <print>
#include <utility>

struct Clase {
    static int const plazas = 30;
};

void leer(int n) { std::println("{}", n); }

template <typename T>
void pasar(T&& x) { leer(std::forward<T>(x)); }

int main() {
    leer(Clase::plazas);
    pasar(Clase::plazas);
}
