import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';

const baseUrl = 'http://4.155.85.250'; 

function randomString(length) {
    const charset = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let res = '';
    while (length--) res += charset[Math.random() * charset.length | 0];
    return res;
}

export default function() {
    let data = setupAdmin();
    escenarioCompleto(data);
}

// =====================================================================
// FASE 1: SETUP (Inicia sesión UNA VEZ como Admin Supremo)
// =====================================================================
export function setupAdmin() {
    console.log('\n[SETUP] Autenticando al Administrador...');
    
    let resInicio = http.get(`${baseUrl}/signin`);
    
    let doc = resInicio.html();
    let csrfToken = doc.find('input[name="_csrf"]').val() || '';

    let resLogin = http.post(`${baseUrl}/`, {
        username: 'admin@citas.local',
        password: 'admin123',
        _csrf: csrfToken
    });

    if (!resLogin.url.includes('/home')) {
        console.error(`\n[FATAL] Login de Admin falló. URL Final: ${resLogin.url}`);
        let errorLog = resLogin.html().find('.error, .alert, .text-danger, [style*="color"]').text();
        if(errorLog) console.log(`[MOTIVO DEL RECHAZO] ${errorLog.replace(/\s+/g, ' ').trim()}`);
        exec.test.abort('Abortando prueba: K6 no pudo entrar al panel de Admin.');
    }

    if (resLogin.url.includes('/cliente')) {
        console.error(`\n[FATAL] Entramos al sistema, pero como CLIENTE.`);
        exec.test.abort('Abortando prueba: Falta de permisos de Administrador.');
    }

    const jar = http.cookieJar();
    const cookiesParaUrl = jar.cookiesForURL(baseUrl);
    
    if (!cookiesParaUrl['JSESSIONID'] || cookiesParaUrl['JSESSIONID'].length === 0) {
        exec.test.abort('Login exitoso, pero K6 no pudo encontrar la cookie en el CookieJar.');
    }

    const cookieValue = cookiesParaUrl['JSESSIONID'][0];
    console.log(`[SETUP OK] Admin logueado. Llave JSESSIONID obtenida.`);
    
    return { sessionCookie: cookieValue }; 
}

// =====================================================================
// FASE 2: EL ATAQUE MÚLTIPLE
// =====================================================================
export function escenarioCompleto(data) {
    if (!data || !data.sessionCookie) {
        exec.test.abort('Fallo de inyección de Cookie.');
    }

    const jar = http.cookieJar();
    jar.set(baseUrl, 'JSESSIONID', data.sessionCookie);

    const randomUser = randomString(6);

    // --- 1. CREAR ESTABLECIMIENTO ---
    let resFormEst = http.get(`${baseUrl}/admin/establecimientos/nuevo`);
    if (!resFormEst.body.includes('<form')) return;

    let resEstablecimiento = resFormEst.submitForm({
        formSelector: 'form',
        fields: { nombre: `Establecimiento ${randomUser}` }
    });
    
    check(resEstablecimiento, { 'Establecimiento creado': (r) => r.url.includes('/home') });
    
    let idEstablecimiento = 1;
    if (resEstablecimiento.body) {
        const matchEst = String(resEstablecimiento.body).match(/\/admin\/establecimientos\/(\d+)\/sucursales\/nuevo/);
        if (matchEst) idEstablecimiento = matchEst[1];
    }
    sleep(1);

    // --- 2. CREAR SUCURSAL ---
    let resFormSucursal = http.get(`${baseUrl}/admin/establecimientos/${idEstablecimiento}/sucursales/nuevo`);
    if (!resFormSucursal.body.includes('<form')) return;

    let resSucursal = resFormSucursal.submitForm({
        formSelector: 'form',
        fields: {
            nombre: `Sucursal ${randomUser}`,
            lat: '19.4188039', 
            lon: '-99.141119'
        }
    });
    
    check(resSucursal, { 'Sucursal creada': (r) => r.url.includes('/home') });
    
    let idSucursal = 1; 
    if (resSucursal.body) {
        const matchSuc = String(resSucursal.body).match(/\/admin\/sucursales\/(\d+)/);
        if (matchSuc) idSucursal = matchSuc[1];
    }
    sleep(1);

    // --- 3. CREAR EMPLEADO ---
    let resFormEmp = http.get(`${baseUrl}/admin/sucursales/${idSucursal}/empleados/nuevo`);
    if (!resFormEmp.body.includes('<form')) return;

    let resEmpleado = resFormEmp.submitForm({
        formSelector: 'form',
        fields: {
            nombre: 'Empleado',
            primerApellido: 'Test',
            segundoApellido: 'Prueba',
            idGenero: '2',
            fechaNacimiento: '2003-01-10',
            login: `emp${randomUser}@test.com`,
            password: 'Password123!' 
        }
    });
    
    check(resEmpleado, { 'Empleado creado': (r) => r.url.includes(`/admin/sucursales/${idSucursal}`) });
    sleep(1);
}