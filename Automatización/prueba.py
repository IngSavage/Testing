import pandas as pd
import time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select
from selenium.webdriver.chrome.options import Options

# --- 1. LEER LOS CASOS DE PRUEBA DESDE EL ARCHIVO EXCEL ---
archivo_excel = "casos_prueba_signin.xlsx"

try:
    # Leemos el archivo y rellenamos las celdas vacías con cadenas vacías en lugar de "NaN"
    df = pd.read_excel(archivo_excel)
    df = df.fillna("") 
    casos_de_prueba = df.to_dict(orient="records")
except Exception as e:
    print(f"Error al cargar el archivo Excel: {e}")
    print("Asegúrate de que 'casos_prueba_signin.xlsx' esté en la misma carpeta que el script.")
    exit()

# --- 2. CONFIGURACIÓN DEL NAVEGADOR ---
chrome_options = Options()
chrome_options.add_experimental_option("detach", True) 

driver = webdriver.Chrome(options=chrome_options)
wait = WebDriverWait(driver, 10)
url = "http://4.155.85.250/signin"

def encontrar_elemento_por_label(texto_label, es_select=False):
    etiqueta_html = "select" if es_select else "input"
    xpath = f"//label[contains(text(), '{texto_label}')]/following::{etiqueta_html}[1]"
    return wait.until(EC.presence_of_element_located((By.XPATH, xpath)))

# --- 3. EJECUCIÓN DE LAS PRUEBAS ---
try:
    for caso in casos_de_prueba:
        print(f"\n▶ Ejecutando [{caso['ID']}]: {caso['Escenario']}")
        
        driver.get(url)
        time.sleep(1.5) # Breve espera para asegurar que el DOM cargó completo
        
        # Inyectamos los datos leyendo las columnas exactas del Excel
        encontrar_elemento_por_label("Nombre:").send_keys(str(caso["Nombre"]))
        encontrar_elemento_por_label("Primer apellido:").send_keys(str(caso["Primer Apellido"]))
        encontrar_elemento_por_label("Segundo apellido:").send_keys(str(caso["Segundo Apellido"]))
        
        # Tratamiento especial para el menú desplegable (Género)
        dropdown_genero = Select(encontrar_elemento_por_label("Género:", es_select=True))
        try:
            # Selecciona el valor del Excel, si el Excel dice "-- Selecciona --", elige esa opción
            dropdown_genero.select_by_visible_text(str(caso["Género"]))
        except:
            print(f"  [!] Advertencia: No se encontró la opción de género '{caso['Género']}'")

        encontrar_elemento_por_label("Fecha de nacimiento:").send_keys(str(caso["Fecha Nacimiento"]))
        encontrar_elemento_por_label("Login (correo):").send_keys(str(caso["Correo"]))
        encontrar_elemento_por_label("Contraseña:").send_keys(str(caso["Contrasena"]))

        # Clic en botón "Crear cuenta"
        boton_crear = wait.until(EC.element_to_be_clickable((By.XPATH, "//button[contains(text(), 'Crear cuenta')]")))
        boton_crear.click()

        # Tiempo de visualización por caso
        time.sleep(3) 

    print("\n¡Todas las pruebas del archivo Excel han finalizado!")

except Exception as e:
    print(f"\n Ocurrió un error inesperado durante la ejecución: {e}")