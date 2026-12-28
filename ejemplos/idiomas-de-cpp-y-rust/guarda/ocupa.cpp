#include <experimental/scope>
#include <functional>
#include <print>
#include <vector>

#include "contar.hpp"

using namespace std::experimental;

// region: con-function
class GuardaCualquiera {  // sin plantilla, para guardarla donde sea
public:
    explicit GuardaCualquiera(std::function<void()> f) : accion{std::move(f)} {}
    GuardaCualquiera(const GuardaCualquiera&) = delete;
    GuardaCualquiera& operator=(const GuardaCualquiera&) = delete;
    ~GuardaCualquiera() {
        if (accion) accion();
    }

private:
    std::function<void()> accion;
};
// endregion

int main() {
    // region: guardas
    std::vector<int> v{1, 2, 3}, indice;
    std::size_t antes = v.size();
    const auto deshaz_una = [&v] { v.pop_back(); };
    const auto deshaz_dos = [&v, &indice, antes] {
        v.resize(antes);
        indice.clear();
    };
    // endregion
    std::println("{:<24}{:>10}{:>14}", "", "con una", "con tres");
    std::println("{:<24}{:>10}{:>14}", "lo que captura", sizeof(deshaz_una), sizeof(deshaz_dos));
    {
        scope_exit a{deshaz_una};
        scope_exit b{deshaz_dos};
        std::println("{:<24}{:>10}{:>14}", "scope_exit", sizeof(a), sizeof(b));
        a.release(), b.release();
    }
    {
        scope_fail a{deshaz_una};
        scope_fail b{deshaz_dos};
        std::println("{:<24}{:>10}{:>14}", "scope_fail", sizeof(a), sizeof(b));
    }
    const long p = peticiones;
    {
        GuardaCualquiera a{deshaz_una};
        const long una = peticiones - p;
        GuardaCualquiera b{deshaz_dos};
        const long otra = peticiones - p - una;
        std::println("{:<24}{:>10}{:>14}", "con std::function", sizeof(a), sizeof(b));
        std::println("{:<24}{:>10}{:>14}", "  peticiones de memoria", una, otra);
    }
}
