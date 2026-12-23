#include <cstdlib>
#include <functional>
#include <memory>
#include <new>
#include <print>
#include <string_view>

int peticiones = 0;
void* operator new(std::size_t n) { return ++peticiones, std::malloc(n); }
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t) noexcept { std::free(p); }

template <typename Guarda, typename F>
int al_guardar(F f) {
    peticiones = 0;
    Guarda g = std::move(f);
    return peticiones;
}

template <typename F>
void probar(std::string_view que, F f) {
    int una = al_guardar<std::function<long()>>(f);
    int otra = al_guardar<std::move_only_function<long()>>(f);
    std::println("{:<18}{:>5}{:>10}{:>10}", que, sizeof f, una, otra);
}

int main() {
    long a = 1, b = 2, c = 3, d = 4;
    auto p = std::make_shared<long>(5);
    std::println("{:<18}{:>5}{:>10}{:>10}", "", "bytes", "function", "move_only");
    probar("nada", [] { return 7L; });
    probar("un long", [a] { return a; });
    probar("dos long", [a, b] { return a + b; });
    probar("tres long", [a, b, c] { return a + b + c; });
    probar("cuatro long", [a, b, c, d] { return a + b + c + d; });
    probar("un shared_ptr", [p] { return *p; });
}
