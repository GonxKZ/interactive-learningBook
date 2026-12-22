// Lo que rodea a los programas de Rust. El generador añade un módulo por clase y `main`.
#![allow(warnings)]
use std::alloc::{GlobalAlloc, Layout, System};
use std::cell::RefCell;
use std::rc::{Rc, Weak};

const MAGIA: u64 = 0x4E4F_444F_4E4F_444F;

struct Vigilante;

// Los valores de un nodo siguen en su memoria cuando llega aquí: así se sabe de quién era.
unsafe impl GlobalAlloc for Vigilante {
    unsafe fn alloc(&self, forma: Layout) -> *mut u8 {
        unsafe { System.alloc(forma) }
    }
    unsafe fn dealloc(&self, bloque: *mut u8, forma: Layout) {
        if forma.align() == 8 && forma.size() < 200 {
            let palabras = unsafe { std::slice::from_raw_parts(bloque as *const u64, forma.size() / 8) };
            for lugar in 0..palabras.len().saturating_sub(1) {
                if palabras[lugar] == MAGIA {
                    print!("-n{}", palabras[lugar + 1]);
                    unsafe { *(bloque as *mut u64).add(lugar) = 0 };
                }
            }
        }
        unsafe { System.dealloc(bloque, forma) }
    }
}

#[global_allocator]
static VIGILANTE: Vigilante = Vigilante;

fn paso() {
    print!("|");
}

