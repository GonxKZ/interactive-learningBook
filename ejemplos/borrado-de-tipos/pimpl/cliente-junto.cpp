#include <cstdio>
#include <print>

#include "junto.hpp"

int main() {
    Junto uno("junio");
    uno.apuntar(7);
    uno.apuntar(10);
    std::println("{} en {} bytes", uno.media(), sizeof uno);
    std::fflush(stdout);
}
