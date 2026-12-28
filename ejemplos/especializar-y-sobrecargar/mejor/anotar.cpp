#include <print>

void anotar(long) { std::println("long"); }
void anotar(double) { std::println("double"); }

int main() {
    anotar(7L);
    anotar(7.0);
#ifdef CORRIENTE
    anotar(7);
#endif
}
