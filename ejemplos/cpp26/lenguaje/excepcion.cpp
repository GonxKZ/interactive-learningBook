// lanzar y recoger, al compilar|P3068R5|§7.7.2|__cpp_constexpr_exceptions
constexpr int tres() {
    try {
        throw 3;
    } catch (int x) {
        return x;
    }
}
static_assert(tres() == 3);

int main() {}
