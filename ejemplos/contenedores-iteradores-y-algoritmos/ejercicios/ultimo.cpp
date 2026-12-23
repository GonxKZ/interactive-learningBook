#include <algorithm>
#include <print>
#include <vector>

int main() {
    std::vector v{4, 8, 15, 8, 23};
    auto r = std::find(v.rbegin(), v.rend(), 8);
    std::println("{} {}", *r, r.base() - v.begin());
    v.erase(r.base() - 1);
    std::println("{}", v);
}
