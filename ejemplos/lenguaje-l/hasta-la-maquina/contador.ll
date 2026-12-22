; contador.l traducido a LLVM IR.

; Una función como valor: su código, las variables que se lleva y los niveles que ocupa.
%l.fn = type { ptr, ptr, i64 }
; Lo que el anfitrión puede llamar: nombre, código, niveles, línea y columna.
%l.entrada = type { ptr, ptr, i64, i32, i32 }

; Lo que queda para esta llamada del anfitrión.
@l_presupuesto = external global i64
@l_niveles = external global i64
; Dónde está la llamada en marcha, para las funciones nativas que llegan como valor.
@l_linea = external global i32
@l_columna = external global i32
@l_radio = external constant double
@l_lado = external constant double

@l_cierto = private unnamed_addr constant { i64, [6 x i8] } { i64 6, [6 x i8] c"cierto" }
@l_falso = private unnamed_addr constant { i64, [5 x i8] } { i64 5, [5 x i8] c"falso" }

; El resto del anfitrión está escrito en C.
declare void @l_error(i32, i32, i32) cold noreturn
declare ptr @l_reserva(i64)
declare void @l_escribe(ptr, i32, i32)
declare ptr @l_texto_e(i64)
declare ptr @l_texto_n(double)
declare ptr @l_une(ptr, ptr, i32, i32)
declare zeroext i1 @l_iguales(ptr, ptr, i32, i32)

declare { i64, i1 } @llvm.sadd.with.overflow.i64(i64, i64)
declare { i64, i1 } @llvm.ssub.with.overflow.i64(i64, i64)
declare { i64, i1 } @llvm.smul.with.overflow.i64(i64, i64)
declare i64 @llvm.abs.i64(i64, i1)
declare i64 @llvm.smin.i64(i64, i64)
declare i64 @llvm.smax.i64(i64, i64)
declare double @llvm.sqrt.f64(double)
declare double @llvm.floor.f64(double)
declare double @llvm.fabs.f64(double)
declare double @llvm.minimum.f64(double, double)
declare double @llvm.maximum.f64(double, double)
declare void @llvm.memcpy.p0.p0.i64(ptr, ptr, i64, i1)

; Gasta una unidad de presupuesto.
define internal void @l_gasta(i32 %linea, i32 %columna) alwaysinline {
  %1 = load i64, ptr @l_presupuesto
  %2 = icmp eq i64 %1, 0
  br i1 %2, label %agotado, label %queda
queda:
  %3 = sub i64 %1, 1
  store i64 %3, ptr @l_presupuesto
  ret void
agotado:
  call void @l_error(i32 4, i32 %linea, i32 %columna)
  unreachable
}

; Abre una llamada: gasta una unidad y ocupa los niveles de la función.
define internal void @l_abre(i64 %niveles, i32 %linea, i32 %columna) alwaysinline {
  call void @l_gasta(i32 %linea, i32 %columna)
  %1 = load i64, ptr @l_niveles
  %2 = icmp ugt i64 %niveles, %1
  br i1 %2, label %no_cabe, label %cabe
cabe:
  %3 = sub i64 %1, %niveles
  store i64 %3, ptr @l_niveles
  ret void
no_cabe:
  call void @l_error(i32 5, i32 %linea, i32 %columna)
  unreachable
}

; Lo mismo con una función que llega como valor. Las nativas ocupan 0 niveles y no gastan.
define internal void @l_abre_valor(i64 %niveles, i32 %linea, i32 %columna) alwaysinline {
  store i32 %linea, ptr @l_linea
  store i32 %columna, ptr @l_columna
  %1 = icmp eq i64 %niveles, 0
  br i1 %1, label %lista, label %propia
propia:
  call void @l_abre(i64 %niveles, i32 %linea, i32 %columna)
  br label %lista
lista:
  ret void
}

; Al volver de una llamada quedan libres sus niveles.
define internal void @l_cierra(i64 %niveles) alwaysinline {
  %1 = load i64, ptr @l_niveles
  %2 = add i64 %1, %niveles
  store i64 %2, ptr @l_niveles
  ret void
}

; De `Num` a `Ent`, quitando los decimales. Con `nan` ninguna de las dos comparaciones se cumple.
define internal i64 @l_ent(double %x, i32 %linea, i32 %columna) alwaysinline {
  %1 = fcmp oge double %x, 0xC3E0000000000000
  %2 = fcmp olt double %x, 0x43E0000000000000
  %3 = and i1 %1, %2
  br i1 %3, label %cabe, label %no_cabe
cabe:
  %4 = fptosi double %x to i64
  ret i64 %4
no_cabe:
  call void @l_error(i32 3, i32 %linea, i32 %columna)
  unreachable
}

; Las funciones nativas, con la forma de cualquier otra, por si el programa las usa como valor.
define internal void @n.escribe(ptr %l.entorno, ptr %texto) {
  %1 = load i32, ptr @l_linea
  %2 = load i32, ptr @l_columna
  call void @l_escribe(ptr %texto, i32 %1, i32 %2)
  ret void
}
define internal double @n.raiz(ptr %l.entorno, double %x) {
  %1 = call double @llvm.sqrt.f64(double %x)
  ret double %1
}
define internal double @n.suelo(ptr %l.entorno, double %x) {
  %1 = call double @llvm.floor.f64(double %x)
  ret double %1
}
define internal double @n.num(ptr %l.entorno, i64 %n) {
  %1 = sitofp i64 %n to double
  ret double %1
}
define internal i64 @n.ent(ptr %l.entorno, double %x) {
  %1 = load i32, ptr @l_linea
  %2 = load i32, ptr @l_columna
  %3 = call i64 @l_ent(double %x, i32 %1, i32 %2)
  ret i64 %3
}

@t.0 = private unnamed_addr constant { i64, [3 x i8] } { i64 3, [3 x i8] c"a: " }
@t.1 = private unnamed_addr constant { i64, [5 x i8] } { i64 5, [5 x i8] c", b: " }
@t.2 = private unnamed_addr constant { i64, [9 x i8] } { i64 9, [9 x i8] c"principal" }

; region: contador
define internal %l.fn @f.contador(ptr %l.entorno) {
  %n.celda = call ptr @l_reserva(i64 8)
  store i64 0, ptr %n.celda
  %1 = call ptr @l_reserva(i64 8)
  %2 = getelementptr ptr, ptr %1, i64 0
  store ptr %n.celda, ptr %2
  %3 = insertvalue %l.fn { ptr @f.contador.1, ptr null, i64 5 }, ptr %1, 1
  ret %l.fn %3
}
; endregion

; region: contador-1
define internal i64 @f.contador.1(ptr %l.entorno) {
  %1 = getelementptr ptr, ptr %l.entorno, i64 0
  %2 = load ptr, ptr %1
  %3 = load i64, ptr %2
  %4 = call { i64, i1 } @llvm.sadd.with.overflow.i64(i64 %3, i64 1)
  %5 = extractvalue { i64, i1 } %4, 1
  br i1 %5, label %suma.1.no_cabe, label %suma.1.cabe
suma.1.cabe:
  %6 = extractvalue { i64, i1 } %4, 0
  %7 = getelementptr ptr, ptr %l.entorno, i64 0
  %8 = load ptr, ptr %7
  store i64 %6, ptr %8
  %9 = getelementptr ptr, ptr %l.entorno, i64 0
  %10 = load ptr, ptr %9
  %11 = load i64, ptr %10
  ret i64 %11
suma.1.no_cabe:
  call void @l_error(i32 1, i32 4, i32 15)
  unreachable
}
; endregion

; region: principal
define internal void @f.principal(ptr %l.entorno) {
  %a = alloca %l.fn
  %b = alloca %l.fn
  %ra = alloca i64
  %rb = alloca i64
  call void @l_abre(i64 8, i32 10, i32 13)
  %1 = call %l.fn @f.contador(ptr null)
  call void @l_cierra(i64 8)
  store %l.fn %1, ptr %a
  call void @l_abre(i64 8, i32 11, i32 13)
  %2 = call %l.fn @f.contador(ptr null)
  call void @l_cierra(i64 8)
  store %l.fn %2, ptr %b
  %3 = load %l.fn, ptr %a
  %4 = extractvalue %l.fn %3, 0
  %5 = extractvalue %l.fn %3, 1
  %6 = extractvalue %l.fn %3, 2
  call void @l_abre_valor(i64 %6, i32 12, i32 5)
  %7 = call i64 %4(ptr %5)
  call void @l_cierra(i64 %6)
  %8 = load %l.fn, ptr %a
  %9 = extractvalue %l.fn %8, 0
  %10 = extractvalue %l.fn %8, 1
  %11 = extractvalue %l.fn %8, 2
  call void @l_abre_valor(i64 %11, i32 13, i32 5)
  %12 = call i64 %9(ptr %10)
  call void @l_cierra(i64 %11)
  %13 = load %l.fn, ptr %a
  %14 = extractvalue %l.fn %13, 0
  %15 = extractvalue %l.fn %13, 1
  %16 = extractvalue %l.fn %13, 2
  call void @l_abre_valor(i64 %16, i32 14, i32 14)
  %17 = call i64 %14(ptr %15)
  call void @l_cierra(i64 %16)
  store i64 %17, ptr %ra
  %18 = load %l.fn, ptr %b
  %19 = extractvalue %l.fn %18, 0
  %20 = extractvalue %l.fn %18, 1
  %21 = extractvalue %l.fn %18, 2
  call void @l_abre_valor(i64 %21, i32 15, i32 14)
  %22 = call i64 %19(ptr %20)
  call void @l_cierra(i64 %21)
  store i64 %22, ptr %rb
  %23 = load i64, ptr %ra
  %24 = call ptr @l_texto_e(i64 %23)
  %25 = call ptr @l_une(ptr @t.0, ptr %24, i32 16, i32 19)
  %26 = call ptr @l_une(ptr %25, ptr @t.1, i32 16, i32 32)
  %27 = load i64, ptr %rb
  %28 = call ptr @l_texto_e(i64 %27)
  %29 = call ptr @l_une(ptr %26, ptr %28, i32 16, i32 43)
  call void @l_escribe(ptr %29, i32 16, i32 5)
  ret void
}
; endregion

@l_declaraciones = constant [0 x ptr] []
@l_cuantas_declaraciones = constant i64 0
@l_principal = constant %l.entrada { ptr @t.2, ptr @f.principal, i64 9, i32 9, i32 4 }
@l_reglas = constant [0 x %l.entrada] []
@l_cuantas_reglas = constant i64 0
