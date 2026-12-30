#include <utility>
#include <vector>

#include "espia.hpp"

// region: tipos
struct Ficha {
    const Espia dentro;
};

const Espia fabricar() { return Espia(); }
// endregion

int main() {
    std::vector<Espia> lista;
    std::vector<Ficha> fichas;
    lista.reserve(2);
    fichas.reserve(1);

    // region: usar
    std::puts("un miembro const");
    Ficha f;
    fichas.push_back(std::move(f));

    std::puts("la captura de una lambda");
    Espia e;
    auto guardar = [&lista, e] { lista.push_back(std::move(e)); };
    std::puts("  al llamarla");
    guardar();

    std::puts("una función que devuelve const");
    lista.push_back(fabricar());
    // endregion
}
