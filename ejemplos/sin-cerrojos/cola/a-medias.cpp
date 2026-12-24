#include <print>
#include "cola.h"

int main() {
    Cola cola;
    // Un hilo engancha el 1 y se para. Este sigue como si nada.
    cola.mete_a_medias(1);
    std::println("ayudas {}", cola.ayudas.load());
    cola.mete(2);
    std::println("mete 2, ayudas {}", cola.ayudas.load());
    while (std::optional<long> v = cola.saca()) std::println("saca {}", *v);
}
