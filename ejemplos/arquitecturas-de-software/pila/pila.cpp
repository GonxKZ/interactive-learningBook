// Una pila de sitios de donde leer, como la que lleva un depurador.
#include <cstdio>
#include <vector>

// region: vector
struct Objetivo {
    const char* nombre;
    bool (*lee)(int donde, int& valor);
    bool (*escribe)(int donde, int valor);  // nulo si no sabe
};
// endregion

const int archivo[4] = {100, 200, 300, 400};  // lo que hay en el ejecutable
int memoria[4];                               // y en el proceso

const Objetivo ejecutable = {"el ejecutable",
                             [](int donde, int& valor) { return valor = archivo[donde], true; }, nullptr};
const Objetivo proceso = {"el proceso", [](int donde, int& valor) { return valor = memoria[donde], true; },
                          [](int donde, int valor) { return memoria[donde] = valor, true; }};
const Objetivo grabacion = {"la grabación",
                            [](int donde, int& valor) { return donde == 1 && (valor = 7, true); }, nullptr};

struct Pila {
    std::vector<const Objetivo*> objetivos;

    // region: baja
    void lee(int donde) const {
        for (int i = int(objetivos.size()); i-- > 0;)
            if (int valor; objetivos[i]->lee(donde, valor)) {
                std::printf("  vidas[%d] = %d, lo dice %s\n",
                            donde, valor, objetivos[i]->nombre);
                return;
            }
    }
    // endregion
    void escribe(int donde, int valor) const {
        for (int i = int(objetivos.size()); i-- > 0;)
            if (objetivos[i]->escribe && objetivos[i]->escribe(donde, valor)) return;
        std::puts("  no hay nadie que sepa escribir");
    }
};

int main() {
    Pila pila{{&ejecutable}};
    std::puts("sin arrancar");
    pila.lee(1);
    pila.escribe(1, 3);

    std::puts("en marcha");
    for (int i = 0; i < 4; ++i) memoria[i] = archivo[i];
    pila.objetivos.push_back(&proceso);
    pila.escribe(1, 3);
    pila.lee(1);

    std::puts("mirando atrás en una grabación que solo guardó vidas[1]");
    pila.objetivos.push_back(&grabacion);
    pila.lee(1);
    pila.lee(2);

    std::puts("ha terminado");
    pila.objetivos.resize(1);
    pila.lee(1);
}
