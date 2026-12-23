#include <algorithm>
#include <print>
#include <vector>

int main() {
    std::vector v{5, 3, 9, 1};
    std::vector<int> w;
    std::copy(v.begin(), v.end(), w.begin());
    std::println("{}", w);
}
