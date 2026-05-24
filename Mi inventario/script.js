// ==============================================
// SISTEMA DE INVENTARIO - VERSIÓN FIREBASE (NO FALLA)
// ==============================================
let inventario = [];
let ventas = [];
let indiceEdicion = null;

// 🔴 PEGA AQUÍ TUS DATOS DE FIREBASE (LO QUE COPIASTE ARRIBA)
const firebaseConfig = {
  apiKey: "AIzaSyAa-t4l8W5oWU7TR8nSDHJsFTujqPBNEyU",
  authDomain: "inventario-62a78.firebaseapp.com",
  databaseURL: "https://inventario-62a78-default-rtdb.firebaseio.com/",
  projectId: "inventario-62a78",
  storageBucket: "inventario-62a78.firebasestorage.app",
  messagingSenderId: "913666461108",
  appId: "1:913666461108:web:0db8ea4394ae4a5faa76e1"
};

// INICIALIZAR FIREBASE
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// ELEMENTOS HTML
const formProducto = document.getElementById('formProducto');
const imagenInput = document.getElementById('imagenInput');
const vistaImagen = document.getElementById('vistaImagen');
const cuerpoTabla = document.getElementById('cuerpoTabla');
const filtroCategoria = document.getElementById('filtroCategoria');
const movimientoCategoria = document.getElementById('movimientoCategoria');
const productoMovimiento = document.getElementById('productoMovimiento');
const guardarMovimiento = document.getElementById('guardarMovimiento');
const cuerpoVentas = document.getElementById('cuerpoVentas');
const totalGeneralVentasEl = document.getElementById('totalGeneralVentas');
const totalCompraVentasEl = document.getElementById('totalCompraVentas');
const totalCantidadVentasEl = document.getElementById('totalCantidadVentas');
const totalDescuentoVentasEl = document.getElementById('totalDescuentoVentas');
const btnCancelar = document.getElementById('btnCancelar');
const tituloForm = document.getElementById('titulo-form');
const btnImprimir = document.getElementById('btnImprimir');
const btnImprimirStockBajo = document.getElementById('btnImprimirStockBajo');
const btnPDF = document.getElementById('btnPDF');
const btnImprimirVentas = document.getElementById('btnImprimirVentas');
const ventasFecha = document.getElementById('ventasFecha');
const cerrarModalImagenBtn = document.getElementById('cerrarModalImagen');
const modalImagen = document.getElementById('modalImagen');

const totalDiaEl = document.getElementById('totalDia');
const totalSemanaEl = document.getElementById('totalSemana');
const totalMesEl = document.getElementById('totalMes');

const tipoMovimiento = document.getElementById('tipoMovimiento');
const cantidadMovimiento = document.getElementById('cantidadMovimiento');
const rebajaVenta = document.getElementById('rebajaVenta');
const totalVentaCalculado = document.getElementById('totalVentaCalculado');

// ==============================================
// CARGA INICIAL: LEE LOS DATOS Y SE QUEDA ESCUCHANDO
// ==============================================
window.addEventListener('load', () => {
    cargarDatosEnTiempoReal();
    if (productoMovimiento) productoMovimiento.addEventListener('change', calcularTotalVenta);
    if (cantidadMovimiento) cantidadMovimiento.addEventListener('input', calcularTotalVenta);
    if (rebajaVenta) rebajaVenta.addEventListener('input', calcularTotalVenta);
    if (filtroCategoria) filtroCategoria.addEventListener('change', actualizarTabla);
    if (movimientoCategoria) movimientoCategoria.addEventListener('change', () => llenarSelectProductos(movimientoCategoria.value));
    if (btnImprimir) btnImprimir.addEventListener('click', () => window.print());
    if (btnImprimirStockBajo) btnImprimirStockBajo.addEventListener('click', imprimirStockBajo);
    if (btnPDF) btnPDF.addEventListener('click', generarPDF);
    if (btnImprimirVentas) btnImprimirVentas.addEventListener('click', imprimirVentas);
    if (ventasFecha) ventasFecha.addEventListener('change', () => llenarListaVentas());
    if (imagenInput) imagenInput.addEventListener('change', procesarImagen);
    if (formProducto) formProducto.addEventListener('submit', handleProductoSubmit);
    if (btnCancelar) btnCancelar.addEventListener('click', resetFormProducto);
    if (guardarMovimiento) guardarMovimiento.addEventListener('click', handleMovimiento);

    if (cerrarModalImagenBtn) cerrarModalImagenBtn.addEventListener('click', cerrarImagenGrande);
    if (modalImagen) modalImagen.addEventListener('click', event => {
        if (event.target === modalImagen) cerrarImagenGrande();
    });

    // Poner la fecha por defecto en el selector de ventas a hoy y refrescar lista
    if (ventasFecha) {
        if (!ventasFecha.value) {
            const hoy = new Date();
            const yy = hoy.getFullYear();
            const mm = String(hoy.getMonth() + 1).padStart(2, '0');
            const dd = String(hoy.getDate()).padStart(2, '0');
            ventasFecha.value = `${yy}-${mm}-${dd}`;
        }
        llenarListaVentas();
    }
});

// ==============================================
// FUNCIÓN PRINCIPAL: CARGAR Y ACTUALIZAR
// ==============================================
function cargarDatosEnTiempoReal() {
    // LEER INVENTARIO
    db.ref('inventario').on('value', snapshot => {
        inventario = [];
        const datos = snapshot.val();
        if(datos) {
            Object.values(datos).forEach(prod => inventario.push(prod));
        }
        actualizarTabla();
        if (btnImprimirStockBajo) verificarStockBajo();
        llenarSelectProductos(movimientoCategoria ? movimientoCategoria.value : undefined);
    });

    // LEER VENTAS
    db.ref('ventas').on('value', snapshot => {
        ventas = [];
        const datos = snapshot.val();
        if(datos) {
            Object.values(datos).forEach(vent => ventas.push(vent));
        }
        calcularTotalesVentas();
        llenarListaVentas();
    });
}

// ==============================================
// GUARDAR PRODUCTO
// ==============================================
async function guardarProductoDB(producto) {
    try {
        await db.ref('inventario/' + producto.id).set(producto);
        return true;
    } catch (e) {
        console.error(e);
        return false;
    }
}

// ==============================================
// GUARDAR VENTA
// ==============================================
async function guardarVentaDB(venta) {
    try {
        await db.ref('ventas/' + Date.now()).set(venta);
        return true;
    } catch (e) {
        console.error(e);
        return false;
    }
}

function calcularTotalVenta() {
    if (tipoMovimiento.value !== 'venta' || !productoMovimiento.value) {
        totalVentaCalculado.value = 'S/ 0.00';
        return;
    }
    const prod = inventario.find(p => p.id == productoMovimiento.value);
    const cant = Number(cantidadMovimiento.value) || 0;
    const reb = Number(rebajaVenta.value) || 0;
    const total = (prod.precioVenta * cant) - reb;
    totalVentaCalculado.value = `S/ ${Math.max(0, total).toFixed(2)}`;
}

function procesarImagen(event) {
    const archivo = event.target.files[0];
    if (!archivo) return;

    const lector = new FileReader();
    lector.onload = evt => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 192;
            canvas.height = 192;
            const ctx = canvas.getContext('2d');
            const tam = Math.min(img.width, img.height);
            const x = (img.width - tam) / 2;
            const y = (img.height - tam) / 2;
            ctx.drawImage(img, x, y, tam, tam, 0, 0, 192, 192);
            vistaImagen.src = canvas.toDataURL();
            vistaImagen.style.display = 'block';
        };
        img.src = evt.target.result;
    };
    lector.readAsDataURL(archivo);
}



// ==============================================
// AGREGAR / EDITAR PRODUCTO
// ==============================================
function handleProductoSubmit(event) {
    event.preventDefault();

    const producto = {
        id: indiceEdicion !== null ? inventario[indiceEdicion].id : Date.now(),
        imagen: vistaImagen.src,
        nombre: document.getElementById('nombre').value.trim(),
        categoria: document.getElementById('categoria').value.trim(),
        precioCompra: Number(document.getElementById('precioCompra').value) || 0,
        precioVenta: Number(document.getElementById('precioVenta').value) || 0,
        stock: Number(document.getElementById('stock').value) || 0
    };

    guardarProductoDB(producto).then(ok => {
        if (ok) {
            resetFormProducto();
            alert('✅ GUARDADO CORRECTAMENTE! YA SE QUEDA PARA SIEMPRE');
        } else {
            alert('❌ ERROR: Revisa la configuración de Firebase');
        }
    });
}

function resetFormProducto() {
    indiceEdicion = null;
    tituloForm.textContent = 'Agregar Nuevo Producto';
    btnCancelar.style.display = 'none';
    formProducto.reset();
    vistaImagen.src = '';
    vistaImagen.style.display = 'none';
}



// ==============================================
// REGISTRAR VENTA / COMPRA
// ==============================================
function handleMovimiento() {
    const id = Number(productoMovimiento.value);
    const tipo = tipoMovimiento.value;
    const cant = Number(cantidadMovimiento.value);
    const reb = Number(rebajaVenta.value) || 0;

    const prod = inventario.find(p => p.id === id);
    if (!prod) return alert('Producto no encontrado');
    if (tipo === 'venta' && prod.stock < cant) return alert('❌ Sin stock suficiente');

    if (tipo === 'venta') {
        const totalVenta = (prod.precioVenta * cant) - reb;
        const registroVenta = {
            fecha: new Date().toISOString(),
            producto: prod.nombre,
            cantidad: cant,
            precioCompra: prod.precioCompra,
            precioUnitario: prod.precioVenta,
            rebajaAplicada: reb,
            total: Math.max(0, totalVenta)
        };
        guardarVentaDB(registroVenta).then(okVenta => {
            if (!okVenta) {
                alert('❌ Error al registrar la venta');
                return;
            }
            actualizarStockYGuardar(prod, tipo, cant);
        });
        return;
    }

    actualizarStockYGuardar(prod, tipo, cant);
}

function actualizarStockYGuardar(prod, tipo, cant) {
    prod.stock += tipo === 'compra' ? cant : -cant;
    guardarProductoDB(prod).then(ok => {
        if (ok) {
            alert('✅ Movimiento registrado y guardado.');
            cantidadMovimiento.value = '';
            rebajaVenta.value = '0';
        } else {
            alert('❌ Error al actualizar stock');
        }
    });
}

// ==============================================
// MOSTRAR TABLA
// ==============================================
function actualizarTabla() {
    if (!cuerpoTabla) return;
    cuerpoTabla.innerHTML = '';
    const filtro = filtroCategoria ? filtroCategoria.value : 'todos';
    const lista = filtro === 'todos' ? inventario : inventario.filter(p => p.categoria === filtro);

    if(lista.length === 0) {
        cuerpoTabla.innerHTML = `<tr><td colspan="7" style="padding:20px;text-align:center;">📭 Sin productos registrados</td></tr>`;
        return;
    }

    lista.forEach((p, i) => {
        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td><img src="${p.imagen}" class="imagen-clickeable" style="width:40px;height:40px;object-fit:cover;" /></td>
            <td>${p.nombre}</td>
            <td>${p.categoria}</td>
            <td>S/ ${p.precioCompra.toFixed(2)}</td>
            <td>S/ ${p.precioVenta.toFixed(2)}</td>
            <td><strong>${p.stock}</strong></td>
            <td>
                <button onclick="editarProductoById(${p.id})">✏️</button>
                <button onclick="eliminarProducto(${p.id})">🗑️</button>
            </td>
        `;
        if (Number(p.stock) <= 1) {
            fila.classList.add('stock-bajo');
        }
        const imagen = fila.querySelector('img');
        if (imagen) {
            imagen.addEventListener('click', () => abrirImagenGrande(p.imagen, p.nombre));
        }
        cuerpoTabla.appendChild(fila);
    });
}

function abrirImagenGrande(src, titulo) {
    const modal = document.getElementById('modalImagen');
    const imagen = document.getElementById('imagenGrande');
    const tituloImagen = document.getElementById('tituloImagenGrande');
    modal.style.display = 'flex';
    imagen.src = src;
    tituloImagen.textContent = titulo || 'Imagen del producto';
}

function cerrarImagenGrande() {
    const modal = document.getElementById('modalImagen');
    const imagen = document.getElementById('imagenGrande');
    modal.style.display = 'none';
    imagen.src = '';
}

function editarProductoById(id) {
    const index = inventario.findIndex(p => p.id == id);
    if (index === -1) return alert('Producto no encontrado');
    indiceEdicion = index;
    const p = inventario[index];
    document.getElementById('nombre').value = p.nombre;
    document.getElementById('categoria').value = p.categoria;
    document.getElementById('precioCompra').value = p.precioCompra;
    document.getElementById('precioVenta').value = p.precioVenta;
    document.getElementById('stock').value = p.stock;
    vistaImagen.src = p.imagen;
    vistaImagen.style.display = 'block';
    tituloForm.textContent = 'Modificar Producto';
    const formSection = document.getElementById('formProducto');
    if (formSection) {
        formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    document.getElementById('nombre').focus();
    btnCancelar.style.display = 'inline';
}

function eliminarProducto(id) {
    if(confirm("¿Eliminar? Se borrará de todos los dispositivos.")) {
        db.ref('inventario/' + id).remove();
    }
}

function llenarSelectProductos(categoria) {
    if (!productoMovimiento) return;
    productoMovimiento.innerHTML = '<option value="">-- Seleccionar --</option>';
    const lista = categoria && categoria !== '' ? inventario.filter(p => p.categoria === categoria) : inventario;
    lista.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.nombre;
        productoMovimiento.appendChild(opt);
    });
}

// ==============================================
// CÁLCULO DE TOTALES
// ==============================================
function calcularTotalesVentas() {
    const hoy = new Date();
    const inicioDia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).getTime();
    const inicioSemana = new Date(hoy.setDate(hoy.getDate() - hoy.getDay())).getTime();
    const inicioMes = new Date(hoy.getFullYear(), hoy.getMonth(), 1).getTime();

    let dia = 0, semana = 0, mes = 0;

    ventas.forEach(v => {
        try {
            const fecha = new Date(v.fecha).getTime();
            const val = Number(v.total) || 0;
            if(fecha >= inicioDia) dia += val;
            if(fecha >= inicioSemana) semana += val;
            if(fecha >= inicioMes) mes += val;
        } catch(e) {}
    });

    totalDiaEl.textContent = `S/ ${dia.toFixed(2)}`;
    totalSemanaEl.textContent = `S/ ${semana.toFixed(2)}`;
    totalMesEl.textContent = `S/ ${mes.toFixed(2)}`;
}

/*function generarPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.text(`Reporte Inventario - ${new Date().toLocaleString()}`, 15, 15);
    const datos = inventario.map(p => [p.nombre, p.categoria, `S/${p.precioCompra.toFixed(2)}`, `S/${p.precioVenta.toFixed(2)}`, p.stock]);
    doc.autoTable({ startY: 25, head: [['Producto', 'Cat', 'P.Compra', 'P.Venta', 'Stock']], body: datos });
    doc.save('inventario.pdf');
}*/

function verificarStockBajo() {
    const productosBajos = inventario.filter(p => Number(p.stock) <= 1);
    if (!productosBajos.length) return;
    const lista = productosBajos.map(p => `${p.nombre} (${p.stock})`).join(', ');
    alert(`ATENCIÓN: Reponer productos con stock 0 o 1:\n${lista}`);
}

function imprimirStockBajo() {
    const productosBajos = inventario.filter(p => Number(p.stock) <= 1);
    if (!productosBajos.length) return alert('No hay productos con stock 0 o 1 para imprimir.');

    const ventana = window.open('', '_blank');
    if (!ventana) return alert('Permite ventanas emergentes para imprimir.');

    const estilo = `
        <style>
            @page { margin: 0; }
            body { font-family: Arial, Helvetica, sans-serif; margin: 0; padding: 20px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #888; padding: 10px; text-align: left; }
            th { background-color: #f4f4f4; }
            h1 { margin-bottom: 12px; }
            p { margin-bottom: 16px; }
        </style>`;

    const filas = productosBajos.map(p => `
        <tr>
            <td>${p.nombre}</td>
            <td>${p.categoria}</td>
            <td>S/ ${p.precioCompra.toFixed(2)}</td>
            <td>S/ ${p.precioVenta.toFixed(2)}</td>
            <td>${p.stock}</td>
        </tr>
    `).join('');

    ventana.document.write(`<html><head><title>Stock Bajo 0/1</title>${estilo}</head><body>`);
    ventana.document.write(`<h1>Productos con stock crítico</h1>`);
    ventana.document.write(`<p>Total de productos: ${productosBajos.length}</p>`);
    ventana.document.write(`<table><thead><tr><th>Nombre</th><th>Categoría</th><th>Precio Compra</th><th>Precio Venta</th><th>Stock</th></tr></thead><tbody>${filas}</tbody></table>`);
    ventana.document.write(`<script>window.onload=function(){window.print(); setTimeout(()=>window.close(),500);}</script>`);
    ventana.document.write('</body></html>');
    ventana.document.close();
}

function obtenerPrecioCompraVenta(venta) {
    if (venta.precioCompra != null) {
        return Number(venta.precioCompra);
    }
    const producto = inventario.find(p => p.nombre === venta.producto);
    return producto ? Number(producto.precioCompra) : 0;
}

function llenarListaVentas() {
    if (!cuerpoVentas) return;
    cuerpoVentas.innerHTML = '';
    if (!ventas || ventas.length === 0) {
        cuerpoVentas.innerHTML = `<tr><td colspan="7" style="padding:20px;text-align:center;">No hay ventas registradas</td></tr>`;
        if (totalCantidadVentasEl) totalCantidadVentasEl.textContent = '0';
        if (totalCompraVentasEl) totalCompraVentasEl.textContent = 'S/ 0.00';
        if (totalDescuentoVentasEl) totalDescuentoVentasEl.textContent = 'S/ 0.00';
        if (totalGeneralVentasEl) totalGeneralVentasEl.textContent = 'S/ 0.00';
        return;
    }

    // Aplicar filtro por la fecha seleccionada (si existe)
    const rango = getRangoFechasSeleccionado();
    const ventasFiltradas = aplicarFiltroFecha(ventas, rango.start, rango.end);

    if (!ventasFiltradas.length) {
        cuerpoVentas.innerHTML = `<tr><td colspan="7" style="padding:20px;text-align:center;">No hay ventas para la fecha seleccionada</td></tr>`;
        if (totalCantidadVentasEl) totalCantidadVentasEl.textContent = '0';
        if (totalCompraVentasEl) totalCompraVentasEl.textContent = 'S/ 0.00';
        if (totalDescuentoVentasEl) totalDescuentoVentasEl.textContent = 'S/ 0.00';
        if (totalGeneralVentasEl) totalGeneralVentasEl.textContent = 'S/ 0.00';
        return;
    }

    let totalCantidad = 0;
    let totalCompra = 0;
    let totalDescuento = 0;
    ventasFiltradas.forEach(v => {
        const precioCompra = obtenerPrecioCompraVenta(v);
        const cantidad = Number(v.cantidad) || 0;
        const descuento = Number(v.rebajaAplicada || 0);
        totalCantidad += cantidad;
        totalCompra += precioCompra * cantidad;
        totalDescuento += descuento;
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${new Date(v.fecha).toLocaleString()}</td>
            <td>${v.producto}</td>
            <td>${cantidad}</td>
            <td>S/ ${precioCompra.toFixed(2)}</td>
            <td>S/ ${Number(v.precioUnitario).toFixed(2)}</td>
            <td>S/ ${descuento.toFixed(2)}</td>
            <td>S/ ${Number(v.total).toFixed(2)}</td>
        `;
        cuerpoVentas.appendChild(tr);
    });

    const total = ventasFiltradas.reduce((acc, v) => acc + (Number(v.total) || 0), 0);
    if (totalCantidadVentasEl) totalCantidadVentasEl.textContent = totalCantidad;
    if (totalCompraVentasEl) totalCompraVentasEl.textContent = `S/ ${totalCompra.toFixed(2)}`;
    if (totalDescuentoVentasEl) totalDescuentoVentasEl.textContent = `S/ ${totalDescuento.toFixed(2)}`;
    if (totalGeneralVentasEl) totalGeneralVentasEl.textContent = `S/ ${total.toFixed(2)}`;
}

function imprimirVentas() {
    try {
        const ventana = window.open('', '_blank');
        if (!ventana) return alert('Permite ventanas emergentes para imprimir.');
        const estilo = `
            <style>
                @page { margin: 0; }
                body { font-family: Arial, Helvetica, sans-serif; margin: 0; padding: 20px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                table { width: 100%; border-collapse: collapse; }
                th, td { border: 1px solid #888; padding: 8px; text-align: left; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                th { background-color: #f4f4f4; }
                p { margin-bottom: 16px; font-size: 1rem; }
                thead th:nth-child(1), tbody td:nth-child(1) { background-color: #e8f0ff; }
                thead th:nth-child(2), tbody td:nth-child(2) { background-color: #fff7e8; }
                thead th:nth-child(3), tbody td:nth-child(3) { background-color: #e8fff5; }
                thead th:nth-child(4), tbody td:nth-child(4) { background-color: #fff0f2; }
                thead th:nth-child(5), tbody td:nth-child(5) { background-color: #f2e8ff; }
                thead th:nth-child(6), tbody td:nth-child(6) { background-color: #fff4e8; }
                thead th:nth-child(7), tbody td:nth-child(7) { background-color: #e8ffe8; }
                tfoot th, tfoot td { background-color: #d8e2ef; font-weight: 700; }
            </style>`;
        const rango = getRangoFechasSeleccionado();
        const ventasFiltradas = aplicarFiltroFecha(ventas, rango.start, rango.end);
        const filas = ventasFiltradas.length ? ventasFiltradas.map(v => {
            const precioCompra = obtenerPrecioCompraVenta(v);
            const descuento = Number(v.rebajaAplicada || 0);
            return `
            <tr>
                <td>${new Date(v.fecha).toLocaleString()}</td>
                <td>${v.producto}</td>
                <td>${v.cantidad}</td>
                <td>S/ ${precioCompra.toFixed(2)}</td>
                <td>S/ ${Number(v.precioUnitario).toFixed(2)}</td>
                <td>S/ ${descuento.toFixed(2)}</td>
                <td>S/ ${Number(v.total).toFixed(2)}</td>
            </tr>
        `}).join('') : `<tr><td colspan="7" style="text-align:center;padding:20px">No hay ventas registradas</td></tr>`;

        const totalCantidad = ventasFiltradas.reduce((acc, v) => acc + (Number(v.cantidad) || 0), 0);
        const totalVenta = ventasFiltradas.reduce((acc, v) => acc + (Number(v.total) || 0), 0);
        const totalCompra = ventasFiltradas.reduce((acc, v) => acc + (obtenerPrecioCompraVenta(v) * (Number(v.cantidad) || 0)), 0);
        const totalDescuento = ventasFiltradas.reduce((acc, v) => acc + (Number(v.rebajaAplicada || 0)), 0);

        const etiquetaFecha = ventasFecha && ventasFecha.value ? ventasFecha.value : 'Todas las fechas';
        ventana.document.write(`<html><head><title>Ventas - ${etiquetaFecha}</title>${estilo}</head><body>`);
        ventana.document.write(`<p><strong>Fecha de venta:</strong> ${etiquetaFecha}</p>`);
        ventana.document.write(`<table><thead><tr><th>Fecha</th><th>Producto</th><th>Cantidad</th><th>Precio Compra</th><th>P.Unit</th><th>Descuento</th><th>Importe</th></tr></thead><tbody>${filas}</tbody><tfoot><tr><th colspan="2">Totales</th><th>${totalCantidad}</th><th>S/ ${totalCompra.toFixed(2)}</th><th></th><th>S/ ${totalDescuento.toFixed(2)}</th><th>S/ ${totalVenta.toFixed(2)}</th></tr></tfoot></table>`);
        ventana.document.write(`<script>window.onload=function(){window.print(); setTimeout(()=>window.close(),500);}</script>`);
        ventana.document.write('</body></html>');
        ventana.document.close();
    } catch (e) {
        console.error(e);
        alert('Error al preparar la impresión de ventas');
    }
}

function getRangoFechasSeleccionado() {
    let start = null, end = null;
    if (ventasFecha && ventasFecha.value) {
        const d = new Date(ventasFecha.value);
        start = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23,59,59,999).getTime();
    }
    return { start, end };
}

function aplicarFiltroFecha(lista, start, end) {
    // Si hay un selector `ventasFecha`, comparar por la fecha local (YYYY-MM-DD)
    if (ventasFecha && ventasFecha.value) {
        const sel = ventasFecha.value; // formato YYYY-MM-DD
        return lista.filter(v => {
            try {
                const sd = new Date(v.fecha);
                const y = sd.getFullYear();
                const m = String(sd.getMonth() + 1).padStart(2, '0');
                const d = String(sd.getDate()).padStart(2, '0');
                return `${y}-${m}-${d}` === sel;
            } catch (e) { return false; }
        });
    }

    if (!start && !end) return lista.slice();
    return lista.filter(v => {
        try {
            const t = new Date(v.fecha).getTime();
            if (start && t < start) return false;
            if (end && t > end) return false;
            return true;
        } catch (e) { return false; }
    });
}

