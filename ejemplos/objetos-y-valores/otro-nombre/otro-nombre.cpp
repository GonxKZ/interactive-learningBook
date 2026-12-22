#include <print>

struct Particula {
    int x;
    int v;
};

int main() {
    Particula p{0, 3};
    Particula copia = p;
    Particula& alias = p;

    copia.x = 50;
    alias.x = 100;

    std::println("p.x = {}, copia.x = {}, alias.x = {}",
                 p.x, copia.x, alias.x);
    std::println("alias está en el sitio de p: {}", &alias == &p);
    std::println("copia está en el sitio de p: {}", &copia == &p);
}
