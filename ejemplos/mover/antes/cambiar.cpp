#include <iostream>
#include <vector>

#include "pedir.hpp"

// region: usar
std::vector<double> crear() { return std::vector<double>(1000); }

int main() {
    std::vector<double> v;
    v = crear();
    std::cout << "v = crear();      " << desde_antes() << " bytes\n";

    std::vector<double> w;
    crear().swap(w);
    std::cout << "crear().swap(w);  " << desde_antes() << " bytes\n";
}
// endregion
