"""Un lenguaje que solo sabe sumar y multiplicar, y deja LLVM IR."""
import ast, sys

# region: traduce
def traduce(nodo, lineas):
    match nodo:
        case ast.Name(id=nombre):
            return f"%{nombre}"
        case ast.Constant(value=numero):
            return str(numero)
        case ast.BinOp(left=a, op=op, right=b):
            a, b = traduce(a, lineas), traduce(b, lineas)
            cual = {ast.Add: "add", ast.Mult: "mul"}[type(op)]
            lineas.append(f"  %t{len(lineas)} = {cual} i32 {a}, {b}")
            return f"%t{len(lineas) - 1}"
# endregion

lineas = []
sale = traduce(ast.parse(sys.argv[1], mode="eval").body, lineas)
print("define i32 @cuenta(i32 %a, i32 %b) {", *lineas, f"  ret i32 {sale}", "}", sep="\n")
