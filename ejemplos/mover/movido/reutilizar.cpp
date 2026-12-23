#include <iostream>
#include <string>
#include <utility>
#include <vector>

int main() {
    // region: bucle
    std::vector<std::string> lineas;
    std::string linea;
    while (std::getline(std::cin, linea)) lineas.push_back(std::move(linea));
    // endregion
    std::cout << lineas.size() << " líneas, y la última es «" << lineas.back() << "»\n";
}
