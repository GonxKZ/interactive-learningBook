#include <cstdlib>
#include <print>
#include <stdexcept>
#include <string_view>

struct Aviso {
    const char* nombre;
    explicit Aviso(const char* n) : nombre{n} {}
    ~Aviso() { std::println("se suelta {}", nombre); }
};

// region: salir
Aviso registro{"el registro"};

void trabajar(std::string_view como) {
    Aviso archivo{"el archivo"};
    if (como == "return") return;
    if (como == "exit") std::exit(0);
    if (como == "abort") std::abort();
    if (como == "throw") throw std::runtime_error{"nadie me espera"};
}

int main(int, char** argumentos) {
    trabajar(argumentos[1]);
}
// endregion
