constexpr int probar() {
    const int limite = 10;
    int* p = const_cast<int*>(&limite);
    *p = 99;
    return limite;
}

static_assert(probar() == 99);
