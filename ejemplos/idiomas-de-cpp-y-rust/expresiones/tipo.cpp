#include <print>

#include "vectores.hpp"

using namespace plantillas;

template <class T>
void ensena(const T&) {
    std::println("{}\n{} bytes", __PRETTY_FUNCTION__, sizeof(T));
}

int main() {
    const Vec a(4), b(4), c(4), d(4);
    ensena((a + b) / (c - d));
}
