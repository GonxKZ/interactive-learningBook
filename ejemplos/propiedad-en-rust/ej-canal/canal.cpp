#include <cstdio>
#include <utility>

struct Canal {
    int numero;
    explicit Canal(int n) : numero(n) {}
    Canal(Canal&& otro) : numero(std::exchange(otro.numero, -1)) {}
    ~Canal() {
        if (numero >= 0) {
            std::printf("cierra el %d\n", numero);
        } else {
            std::printf("destructor sin nada que cerrar\n");
        }
    }
};

Canal pasar(Canal canal) {
    return canal;
}

int main() {
    Canal a(3);
    Canal b = pasar(std::move(a));
    std::printf("b tiene el %d\n", b.numero);
}
