#include <print>

int media(int suma, int cuantas) {
    return cuantas == 0 ? 0 : suma / cuantas;
}

int main() {
    std::println("{} {}", media(12, 4), media(0, 0));
}
