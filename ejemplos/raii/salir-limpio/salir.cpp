#include <cstdlib>
#include <print>
#include <string_view>
#include "descriptor.hpp"

// region: marca
// Mientras existe `en-marcha`, no se puede arrancar otra copia del programa.
struct Marca {
    Descriptor archivo{"en-marcha", O_WRONLY | O_CREAT | O_EXCL};
    ~Marca() { unlink("en-marcha"); }
};
// endregion

#ifdef CON_EXCEPCION
// region: excepcion
struct Terminar {
    int codigo;
};

void trabajar(std::string_view que) {
    if (que == "mal") throw Terminar{3};
}

int main(int, char** argumentos) {
    try {
        Marca marca;
        trabajar(argumentos[1]);
    } catch (const Terminar& t) {
        return t.codigo;
    }
}
// endregion
#else
// region: exit
void trabajar(std::string_view que) {
    if (que == "mal") std::exit(3);
}

int main(int, char** argumentos) {
    Marca marca;
    trabajar(argumentos[1]);
}
// endregion
#endif
