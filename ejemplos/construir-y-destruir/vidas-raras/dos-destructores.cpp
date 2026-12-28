#include "espia.hpp"

int main() {
    Particula* p = new Particula(1, 2);
    std::puts("p->~Particula()");
    p->~Particula();
    std::puts("delete");
    delete p;
}
