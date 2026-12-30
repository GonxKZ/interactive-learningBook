#include <cstdint>
#include <deque>
#include <list>
#include <print>
#include <vector>

std::uintptr_t donde(const long& x) {
    return reinterpret_cast<std::uintptr_t>(&x);
}

// region: seguir
// ¿Sigue el primer elemento en su sitio después de meter otros mil?
template <class Secuencia>
void seguir(const char* nombre, Secuencia numeros) {
    const std::uintptr_t antes = donde(numeros.front());
    for (long i = 0; i < 1000; ++i) numeros.push_back(i);
    const bool quieto = donde(numeros.front()) == antes;
    std::println("{:<22} {}", nombre, quieto ? "quieto" : "se ha mudado");
}
// endregion

int main() {
    seguir("vector", std::vector<long>{42});
    std::vector<long> con_sitio;
    con_sitio.reserve(2000);
    con_sitio.push_back(42);
    seguir("vector con reserve", std::move(con_sitio));
    seguir("deque", std::deque<long>{42});
    seguir("list", std::list<long>{42});
}
