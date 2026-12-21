#![no_std]

pub fn buscar(casillas: &[i32], casilla: i32) -> Option<usize> {
    casillas.iter().position(|&c| c == casilla)
}
