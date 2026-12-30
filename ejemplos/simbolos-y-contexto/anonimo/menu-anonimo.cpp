#include <print>

namespace {
    int veces = 0;
}

void abrir_menu() { std::println("menú: {}", ++veces); }
