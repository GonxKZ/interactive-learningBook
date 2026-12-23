estructura Punto { x: Num, y: Num }

fn principal() {
    sea a = Punto { x: 1.0, y: 2.0 };
    sea b = a con { y: 9.0 };
    escribe(texto(a.y) ++ " y " ++ texto(b.y));
}
