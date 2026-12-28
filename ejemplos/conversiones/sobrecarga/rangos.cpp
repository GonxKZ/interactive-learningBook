#include <print>

void f(int) { std::println("int"); }
void f(double) { std::println("double"); }

int main() {
    f('a');
    f(true);
    f(2.5F);
#ifdef LARGO
    f(7L);
#endif
}
