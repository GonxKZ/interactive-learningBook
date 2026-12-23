#include <cstdio>
#include <cstdlib>
#include <new>

struct Aviso {
    const char *de;
    ~Aviso() { std::printf("    destruye el aviso de %s\n", de); }
};

// region: funciones
void comprueba(int casilla) {
    Aviso aviso{"comprueba"};
    if (casilla < 0) throw "se ha salido por la izquierda";
    if (casilla > 9) throw casilla;
}

void mueve(int casilla) {
    Aviso aviso{"mueve"};
    comprueba(casilla);
}

void intenta(int casilla) {
    try {
        mueve(casilla);
    } catch (const std::bad_alloc &) {
        std::puts("sin memoria");
    }
}
// endregion

int main(int, char **argumentos) {
    std::setvbuf(stdout, nullptr, _IONBF, 0);
    try {
        intenta(std::atoi(argumentos[1]));
    } catch (const char *que) {
        std::printf("main: %s\n", que);
    }
}
