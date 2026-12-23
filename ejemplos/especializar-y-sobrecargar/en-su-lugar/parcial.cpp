template <typename T>
void vaciar(T& x) { x = T{}; }

template <typename T>
void vaciar<T*>(T*& p) { delete p; p = nullptr; }
