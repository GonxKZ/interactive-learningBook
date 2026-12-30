#include <print>

struct Copia { int nota; };
struct Senala { int* nota; };
struct Atada { int& nota; };

int main() {
    int n = 5;
    int& r = n;
    std::println("Copia {}, Senala {}, Atada {}",
                 sizeof(Copia), sizeof(Senala), sizeof(Atada));
    std::println("r {}", sizeof r);
}
