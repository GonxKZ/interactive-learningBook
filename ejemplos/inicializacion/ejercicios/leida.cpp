#include <fstream>
#include <iterator>
#include <print>
#include <vector>

int main() {
    using Numeros = std::istream_iterator<int>;
    std::ifstream archivo("notas.txt");
    std::vector<int> unas((Numeros(archivo)), Numeros());

    std::ifstream otro("notas.txt");
    std::vector<int> otras{Numeros(otro), Numeros()};
    std::println("{} {}", unas, otras);
}
