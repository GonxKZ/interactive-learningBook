template <typename T>
void dentro(T x) {
    if constexpr (sizeof(T) > 100) x.no_existe();
#ifdef SUELTA
    if constexpr (sizeof(T) > 100) no_declarada();
#endif
}

void fuera() {
#ifdef FUERA
    if constexpr (false) {
        int x = 7;
        x.no_existe();
    }
#endif
}

int main() { dentro(7), fuera(); }
