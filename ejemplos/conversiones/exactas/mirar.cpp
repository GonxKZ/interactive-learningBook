#include <iostream>

void mirar(int*) { std::cout << "puede cambiarlo\n"; }
void mirar(const int*) { std::cout << "solo puede leerlo\n"; }

int main() {
    int edad = 30;
    const int mayoria = 18;
    mirar(&edad);
    mirar(&mayoria);
}
