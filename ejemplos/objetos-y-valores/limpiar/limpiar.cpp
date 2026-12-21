#include <cstring>
#include <print>
#include <string>

struct Particula {
    std::string nombre;
    int x;
};

int main() {
    Particula p{"p1", 5};
    std::memset(&p, 0, sizeof p);
    std::println("{}", p.x);
}
