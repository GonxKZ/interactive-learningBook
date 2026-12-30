#include <print>
#include <tuple>

void mostrar(auto... n) { std::println("{}", std::tuple(n...)); }
int doble(int n) { return 2 * n; }
int suma(auto... n) { return (n + ...); }

template <typename... Ts>
void probar(Ts... n) {
    mostrar(n...);
    mostrar(doble(n)...);
    mostrar(suma(n...));
    mostrar(n + suma(n...)...);
    mostrar(static_cast<Ts>(65)...);
}

int main() { probar(1, 2.0, '\3'); }
