#include <print>
#include <vector>

int main() {
    std::vector<int> pocos{7, 9, 4};
    std::vector<long> muchos;
    muchos.assign(pocos.begin(), pocos.end());
    std::println("{}", muchos);
}
