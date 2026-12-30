// una base virtual, al compilar|P3533R2|§9.2.6|__cpp_constexpr_virtual_inheritance
struct A {
    int x = 3;
};
struct B : virtual A {
    constexpr B() = default;
};
static_assert(B{}.x == 3);

int main() {}
