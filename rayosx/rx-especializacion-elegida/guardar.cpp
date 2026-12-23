template <typename T>
int guardar(T) { return 1; }

template <>
int guardar(int*) { return 2; }

template <typename T>
int guardar(T*) { return 3; }

int llamar(int* nota) { return guardar(nota); }
