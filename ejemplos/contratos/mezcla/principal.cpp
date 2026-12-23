#include "saldo.hpp"
#include <cstdio>

int main() {
    std::setvbuf(stdout, nullptr, _IONBF, 0);
    std::printf("la tienda, %d\n", tienda());
    std::printf("el banco, %d\n", banco());
}
