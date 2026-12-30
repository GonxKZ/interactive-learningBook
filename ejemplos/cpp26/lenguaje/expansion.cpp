// repetir al compilar, template for|P1306R5|§8.7|__cpp_expansion_statements
#include <tuple>

int main() {
    int suma = 0;
    template for (auto x : std::tuple(1, -1L)) suma += x;
    return suma;
}
