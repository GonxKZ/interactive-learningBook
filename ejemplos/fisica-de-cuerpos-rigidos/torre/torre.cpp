#include <print>
#include "pila.hpp"

int main() {
    std::vector<Disco> pila = apilar(10);
    for (int segundo = 0; segundo <= 10; ++segundo) {
        if (segundo % 2 == 0)
            std::println("{:2} s: {:5.2f} m", segundo, pila.back().y + 0.5);
        for (int k = 0; k < 60; ++k) paso(pila, 10);
    }
}
