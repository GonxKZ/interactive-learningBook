#include <cstdarg>
#include <generator>

// region: prohibidas
std::generator<int> mezcla() {
    co_yield 1;
    return mezcla();
}

std::generator<int> sin_tipo(int cuantos, ...) { co_yield cuantos; }

auto que_devuelve() { co_yield 1; }

int main() { co_await std::suspend_never{}; }
// endregion
