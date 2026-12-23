#include <print>

namespace fisica {
    int pasos = 60;
    int gravedad = 10;
}

int pasos = 1000;

int main() {
    using namespace fisica;
    std::println("{}", gravedad);
    std::println("{}", pasos);
}
