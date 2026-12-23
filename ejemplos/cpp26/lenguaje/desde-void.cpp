// leer desde un void*, al compilar|P2738R1|§7.7.2|__cpp_constexpr
constexpr int tres() {
    int x = 3;
    const void* p = &x;
    return *static_cast<const int*>(p);
}
static_assert(tres() == 3);

int main() {}
