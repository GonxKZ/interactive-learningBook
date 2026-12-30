// Dos funciones que devuelven lo mismo. Una lo dice y la otra se lo calla.
#include <print>

template <typename T>
auto dicho(T x) -> decltype(x.total()) { return x.total(); }

template <typename T>
auto callado(T x) { return x.total(); }

// Las dos plantillas preguntan si la función de arriba se puede llamar.
template <typename T>
auto probar(T x) -> decltype(dicho(x), void()) { std::println("probar: la plantilla"); }
void probar(...) { std::println("probar: la otra"); }

#ifdef CALLADO
template <typename T>
auto intentar(T x) -> decltype(callado(x), void()) { std::println("intentar: la plantilla"); }
void intentar(...) { std::println("intentar: la otra"); }
#endif

int main() {
    probar(7);
#ifdef CALLADO
    intentar(7);
#endif
}
