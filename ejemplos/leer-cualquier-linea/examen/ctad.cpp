#include <print>
#include <vector>

int main() {
    std::vector v{7, 8, 9};
    std::vector con_llaves{v.begin(), v.end()};
    std::vector con_parentesis(v.begin(), v.end());
    std::println("{} {}", con_llaves.size(), con_parentesis.size());
}
