struct Forma {
    virtual unsigned long area() const = 0;
};

extern "C" unsigned long area_de(const Forma& forma) { return forma.area(); }
