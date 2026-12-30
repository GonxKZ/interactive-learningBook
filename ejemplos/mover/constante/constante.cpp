#include <utility>
#include <vector>

#include "espia.hpp"

int main() {
    std::vector<Espia> lista;
    lista.reserve(2);
    // region: usar
    Espia suelto;
    const Espia fijo;

    std::puts("lista.push_back(std::move(suelto));");
    lista.push_back(std::move(suelto));

    std::puts("lista.push_back(std::move(fijo));");
    lista.push_back(std::move(fijo));
    // endregion
}
