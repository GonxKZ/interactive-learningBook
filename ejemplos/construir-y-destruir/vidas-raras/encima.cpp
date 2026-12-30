#include "espia.hpp"

int main() {
    Particula* p = new Particula(1, 2);
    std::puts("new (p)");
    new (p) Particula(3, 4);
    std::printf("x vale %d\n", p->x());
    std::puts("delete");
    delete p;
}
