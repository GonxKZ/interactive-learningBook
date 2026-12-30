#include <cstdio>

int main() {
    short edad = 25;
    edad = 40000;
    auto byte = reinterpret_cast<const unsigned char*>(&edad);
    std::printf("%d  %02x %02x\n", edad, byte[0], byte[1]);
}
