#include <cstdio>

struct Cosa {
    char nombre;
    Cosa(char n) : nombre{n} { std::printf("nace %c\n", nombre); }
    ~Cosa() { std::printf("muere %c\n", nombre); }
};

struct punto { Cosa x, y; };

int main() {
    punto p = {.x = Cosa('x'), .y = Cosa('y')};
}
