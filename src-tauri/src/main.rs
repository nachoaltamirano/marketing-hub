// Evita que se abra una consola extra en Windows en la versión release. NO BORRAR.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    marketing_hub_lib::run()
}
