template <typename T>
int total(const T& formas) {
    int suma = 0;
    for (const auto& forma : formas) suma += forma.erea();
    return suma;
}

int main() {}
