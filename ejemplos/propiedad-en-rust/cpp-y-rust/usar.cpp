#include <cstdio>
#include <memory>
#include <utility>

int main() {
    auto a = std::make_unique<int>(7);
    auto b = std::move(a);
    std::printf("%d\n", *a);
}
