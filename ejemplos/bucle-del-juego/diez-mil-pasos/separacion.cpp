// Compara dos volcados de la misma caja: ./separacion uno.txt otro.txt
#include <algorithm>
#include <bit>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <print>

int main(int, char** argv) {
    std::ifstream uno{argv[1]}, otro{argv[2]};
    std::uint32_t id, ax, ay, bx, by, sobra;
    int distintas = 0;
    float lejos = 0;
    auto metros = [](std::uint32_t bits) { return std::bit_cast<float>(bits); };
    while (uno >> std::dec >> id >> std::hex >> ax >> ay >> sobra >> sobra) {
        otro >> std::dec >> id >> std::hex >> bx >> by >> sobra >> sobra;
        if (ax != bx || ay != by) distintas++;
        lejos = std::max(lejos, std::hypot(metros(ax) - metros(bx), metros(ay) - metros(by)));
    }
    std::println("{:3} de 256 en otro sitio, la que más a {:.2g} m", distintas, lejos);
}
