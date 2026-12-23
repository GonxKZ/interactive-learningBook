#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <stdexcept>

// region: comprobar
enum class Semantica { ignore, observe, enforce, quick_enforce };

Semantica elegida = Semantica::enforce;
void (*manejador)(const char* predicado);

template <class Predicado>
void comprobar(Predicado se_cumple, const char* escrito) {
    if (elegida == Semantica::ignore) return;
    if (se_cumple()) return;
    if (elegida == Semantica::quick_enforce) __builtin_trap();
    manejador(escrito);
    if (elegida == Semantica::enforce) std::abort();
}
// endregion

// region: descontar
int descontar(int saldo, int gasto) {
    comprobar([&] { return gasto <= saldo; }, "gasto <= saldo");
    return saldo - gasto;
}
// endregion

// region: manejadores
void anotar(const char* predicado) { std::printf("no se cumple: %s\n", predicado); }
void lanzar(const char* predicado) { throw std::logic_error(predicado); }
// endregion

int main(int cuantos, char* palabras[]) {
    std::setvbuf(stdout, nullptr, _IONBF, 0);
    const char* pedida = cuantos > 1 ? palabras[1] : "enforce";
    if (std::strcmp(pedida, "ignore") == 0) elegida = Semantica::ignore;
    if (std::strcmp(pedida, "observe") == 0) elegida = Semantica::observe;
    if (std::strcmp(pedida, "quick-enforce") == 0) elegida = Semantica::quick_enforce;
    manejador = cuantos > 2 ? lanzar : anotar;
    // region: usar
    try {
        std::printf("quedan %d\n", descontar(100, 300));
    } catch (const std::logic_error& e) {
        std::printf("atrapada: %s\n", e.what());
    }
    std::puts("el programa sigue");
    // endregion
}
