#include <utility>
#include <vector>

#include "espia.hpp"

// region: usar
std::vector<Espia> lista;

void guardar(Espia&& e) { lista.push_back(e); }

int main() {
    lista.reserve(2);

    const Espia fijo;
    std::puts("un const con std::move");
    lista.push_back(std::move(fijo));

    std::puts("un temporal que llega por &&");
    guardar(Espia{});
}
// endregion
