#include <print>
#include <vector>

int main() {
    std::vector notas{7, 9};
    std::vector una{notas};
    std::vector dos{notas, notas};
    std::println("{}", una);
    std::println("{}", dos);
}
