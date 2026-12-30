#include <iostream>
#include <string>

int main() {
    const double cafe = 1.5, azucar = 0.0000001;
    std::cout << "café    " + std::to_string(cafe) + " €\n";
    std::cout << "azúcar  " + std::to_string(azucar) + " €\n";
}
