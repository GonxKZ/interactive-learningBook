#include "espia.hpp"

int main() {
    Particula* p = new Particula(1, 2);
    delete p;
    std::puts("delete, otra vez");
    delete p;
}
