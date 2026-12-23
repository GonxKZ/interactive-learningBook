#include <print>

extern int vidas;
int corazones = 2 * vidas;

int main() {
    std::println("vidas {}, corazones {}", vidas, corazones);
}
