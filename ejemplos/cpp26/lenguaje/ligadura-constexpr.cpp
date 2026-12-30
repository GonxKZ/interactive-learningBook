// una ligadura constexpr|P2686R4|§9.1|
struct Punto {
    int x, y;
};
constexpr auto [x, y] = Punto{4, 4};
static_assert(x == y);

int main() {}
