#include <cstddef>
#include <print>

void mostrar(const char* nombre, const void* donde, std::size_t cuantos) {
    auto byte = static_cast<const unsigned char*>(donde);
    std::print("{:7}{} bytes  ", nombre, cuantos);
    for (std::size_t i = 0; i < cuantos; i++) {
        std::print(" {:02x}", byte[i]);
    }
    std::println("");
}

int main() {
    int entero = 1;
    double real = 1.0;
    bool cierto = true;
    mostrar("int", &entero, sizeof entero);
    mostrar("double", &real, sizeof real);
    mostrar("bool", &cierto, sizeof cierto);
}
