#include <vector>

#include "descriptor.hpp"

// region: usar
Descriptor abrir() {
    Descriptor d{"/etc/hostname"};
    std::printf("abrir() ha abierto el %d\n", d.numero());
    return d;
}

int main() {
    std::vector<Descriptor> abiertos;
    {
        Descriptor uno = abrir();
        abiertos.push_back(std::move(uno));
        std::printf("uno tiene ahora el %d\n", uno.numero());
    }
    std::printf("el vector tiene el %d\n", abiertos.front().numero());
}
// endregion
