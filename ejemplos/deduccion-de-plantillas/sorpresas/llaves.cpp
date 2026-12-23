#include <print>
#include <type_traits>
#include <vector>

int main() {
    std::vector<int> notas{7, 9, 4};
    std::vector con_llaves{notas.begin(), notas.end()};
    std::vector con_parentesis(notas.begin(), notas.end());
    std::println("{} {}", con_llaves.size(), con_parentesis.size());
    static_assert(std::is_same_v<decltype(con_llaves), std::vector<std::vector<int>::iterator>>);
}
