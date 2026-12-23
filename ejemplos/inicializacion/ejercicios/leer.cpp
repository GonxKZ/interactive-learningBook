#include <fstream>
#include <iterator>
#include <print>
#include <vector>

int main() {
    using Numeros = std::istream_iterator<int>;
    std::ifstream archivo("notas.txt");
    std::vector<int> notas(Numeros(archivo), Numeros());
    std::println("{}", notas.size());
}
