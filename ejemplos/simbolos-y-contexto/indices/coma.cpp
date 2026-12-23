#include <iostream>

int main() {
    int notas[2][3] = {{1, 2, 3}, {4, 5, 6}};
    std::cout << *notas[1, 0] << '\n';
}
