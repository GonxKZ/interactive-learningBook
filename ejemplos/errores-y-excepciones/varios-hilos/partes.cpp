#include <cstdio>
#include <exception>
#include <stdexcept>
#include <string>
#include <thread>
#include <vector>

// region: sumar
int sumar(const std::vector<int>& notas, std::size_t desde, std::size_t hasta) {
    int suma = 0;
    for (std::size_t i = desde; i < hasta; ++i) {
        if (notas[i] < 0) throw std::runtime_error("la nota " + std::to_string(i) + " es negativa");
        suma += notas[i];
    }
    return suma;
}
// endregion

// region: en-dos-hilos
int sumar_en_dos(const std::vector<int>& notas) {
    const std::size_t mitad = notas.size() / 2;
    int primera = 0, segunda = 0;
    std::exception_ptr fallo;
    std::thread otro([&] {
        try {
            segunda = sumar(notas, mitad, notas.size());
        } catch (...) {
            fallo = std::current_exception();
        }
    });
    try {
        primera = sumar(notas, 0, mitad);
    } catch (...) {
        otro.join();
        throw;
    }
    otro.join();
    if (fallo) std::rethrow_exception(fallo);
    return primera + segunda;
}
// endregion

int main() {
    for (const std::vector<int>& notas : {std::vector{7, 5, 9, 6}, {7, 5, 9, -6}, {-7, 5, 9, 6}}) {
        try {
            std::printf("suman %d\n", sumar_en_dos(notas));
        } catch (const std::exception& e) {
            std::printf("%s\n", e.what());
        }
    }
}
