#include <print>

template <class... Cosas>
void la_primera(Cosas... cosas) {
    std::println("{}", cosas...[0]);
}

int main() {
    la_primera(7, "siete", 7.5);
}
