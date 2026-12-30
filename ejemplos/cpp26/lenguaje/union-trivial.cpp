// una unión con un string dentro|P3074R7|§11.5|__cpp_trivial_union
#include <string>

union Caja {
    std::string texto;
    int numero;
};

int main() { Caja caja; }
