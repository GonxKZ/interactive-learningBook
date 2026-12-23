#include "espia.hpp"

int main() {
    std::puts("new");
    Particula* p = new Particula(1, 2);
    std::printf("x vale %d\n", p->x());
    std::puts("delete");
    delete p;
}
