#include <iostream>

namespace geo {
struct Punto {
    int x, y;
};
int norma(Punto p) { return p.x * p.x + p.y * p.y; }
std::ostream& operator<<(std::ostream& s, Punto p) {
    return s << '(' << p.x << ", " << p.y << ')';
}
}

int main() {
    geo::Punto p{3, 4};
    std::cout << p << '\n';
    std::cout << norma(p) << '\n';
    operator<<(std::cout, "sin apellido\n");
#ifdef PARENTESIS
    std::cout << (norma)(p) << '\n';
#endif
#ifdef ENTERO
    std::cout << norma(7) << '\n';
#endif
}
