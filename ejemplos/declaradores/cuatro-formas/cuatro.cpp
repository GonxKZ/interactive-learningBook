#include <print>

using Manejador = void (*)(int);

void (*instalar(int numero, void (*nuevo)(int)))(int);
Manejador instalar(int numero, Manejador nuevo);
auto instalar(int numero, void (*nuevo)(int)) -> void (*)(int);
auto instalar(int numero, auto (*nuevo)(int) -> void) -> auto (*)(int) -> void;

Manejador instalado[32]{};

Manejador instalar(int numero, Manejador nuevo) {
    Manejador antes = instalado[numero];
    instalado[numero] = nuevo;
    return antes;
}

void avisar(int numero) { std::println("aviso {}", numero); }

int main() {
    std::println("{}", instalar(10, avisar) == nullptr);
    instalar(10, nullptr)(10);
}
