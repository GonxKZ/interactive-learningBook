#include <print>
#include <vector>

int main() {
    // region: copiar
    std::vector<double> real{10.0, 9.5, 8.1};
    std::vector<double> prueba = real;
    prueba[2] = 99;
    std::println("real {}, prueba {}", real[2], prueba[2]);
    // endregion
}
