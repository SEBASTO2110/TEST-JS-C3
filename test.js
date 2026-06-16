
// ====================================================
// MÓDULO DE PEDIDOS ADMIN - Rediseño profesional
// ====================================================

const contenedorPedidos = document.querySelector('#contenedorPedidos');

let listaPedidos = [];
let pedidoSeleccionado = null;
let _previousBodyOverflow = null;

// -----------------------------
// Storage
// -----------------------------
function obtenerPedidos() {
    const datos = localStorage.getItem('pedidos');
    if (!datos) return [];
    try { return JSON.parse(datos); } catch (e) { return []; }
}

function guardarPedidos(pedidos) {
    localStorage.setItem('pedidos', JSON.stringify(pedidos));
}

// -----------------------------
// Renderizar tabla moderna
// -----------------------------
function renderizarPedidos() {
    listaPedidos = obtenerPedidos();
    contenedorPedidos.innerHTML = '';

    if (!listaPedidos || listaPedidos.length === 0) {
        contenedorPedidos.innerHTML = '<p class="texto-placeholder">No hay pedidos registrados.</p>';
        return;
    }

    // Panel contenedor
    const panel = document.createElement('div');
    panel.className = 'panel-pedidos';

    const tabla = document.createElement('table');
    tabla.className = 'tabla-pedidos';

    // Head
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    ['ID', 'Cliente', 'Fecha', 'Productos', 'Total', 'Estado', 'Acciones'].forEach(text => {
        const th = document.createElement('th');
        th.textContent = text;
        headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    tabla.appendChild(thead);

    const tbody = document.createElement('tbody');

    // opcional: ordenar por fecha descendente si el campo existe
    listaPedidos.sort((a,b) => {
        const da = new Date(a.fecha).getTime() || 0;
        const db = new Date(b.fecha).getTime() || 0;
        return db - da;
    });

    listaPedidos.forEach(pedido => {
        const tr = document.createElement('tr');
        tr.className = 'fila-pedido';

        // ID
        const tdId = document.createElement('td'); tdId.textContent = pedido.id; tr.appendChild(tdId);

        // Cliente
        const tdCliente = document.createElement('td');
        tdCliente.textContent = (pedido.cliente && pedido.cliente.nombre) ? pedido.cliente.nombre : '-';
        tr.appendChild(tdCliente);

        // Fecha
        const tdFecha = document.createElement('td');
        tdFecha.textContent = pedido.fecha || '-';
        tr.appendChild(tdFecha);

        // Productos (cantidad)
        const tdProductos = document.createElement('td');
        tdProductos.textContent = pedido.productos ? pedido.productos.length : 0;
        tr.appendChild(tdProductos);

        // Total
        const tdTotal = document.createElement('td');
        tdTotal.textContent = typeof formatearPrecio === 'function' ? formatearPrecio(pedido.total) : ('$' + (pedido.total || 0));
        tr.appendChild(tdTotal);

        // Estado
        const tdEstado = document.createElement('td');
        const spanEstado = document.createElement('span');
        const estado = pedido.estado ? pedido.estado : 'Pendiente';
        spanEstado.className = 'badge-estado';
        spanEstado.textContent = estado;
        const estadoKey = String(estado).toLowerCase();
        if (estadoKey === 'pendiente') spanEstado.classList.add('badge-pendiente');
        else if (estadoKey === 'procesando' || estadoKey === 'en proceso' || estadoKey === 'procesar') spanEstado.classList.add('badge-procesando');
        else if (estadoKey === 'entregado' || estadoKey === 'entrega') spanEstado.classList.add('badge-entregado');
        tdEstado.appendChild(spanEstado);
        tr.appendChild(tdEstado);

        // Acciones
        const tdAcciones = document.createElement('td');
        const btnDetalle = document.createElement('button');
        btnDetalle.className = 'boton-detalle';
        btnDetalle.type = 'button';
        btnDetalle.dataset.id = pedido.id;
        btnDetalle.textContent = 'Ver detalle';
        btnDetalle.addEventListener('click', () => mostrarDetallePedido(pedido.id));
        tdAcciones.appendChild(btnDetalle);
        tr.appendChild(tdAcciones);

        tbody.appendChild(tr);
    });

    tabla.appendChild(tbody);
    panel.appendChild(tabla);
    contenedorPedidos.appendChild(panel);
}

// -----------------------------
// Modal detalle (dinámico)
// -----------------------------
function mostrarDetallePedido(idPedido) {
    const pedido = buscarPedidoPorId(idPedido);
    if (!pedido) return;
    pedidoSeleccionado = pedido;

    // Guardar overflow previo y bloquear scroll
    _previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Overlay
    const overlay = document.createElement('div');
    overlay.className = 'overlay-detalle';
    overlay.id = 'overlayPedido';

    // Modal
    const modal = document.createElement('div');
    modal.className = 'modal-detalle-pedido';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'tituloDetallePedido');

    // Header
    const header = document.createElement('div'); header.className = 'modal-header';
    const titulo = document.createElement('h3'); titulo.id = 'tituloDetallePedido'; titulo.textContent = `Detalle del Pedido #${pedido.id}`;
    const btnCerrar = document.createElement('button'); btnCerrar.className = 'modal-cerrar'; btnCerrar.type = 'button'; btnCerrar.innerHTML = '✕';
    header.appendChild(titulo); header.appendChild(btnCerrar);
    modal.appendChild(header);

    // Contenido: cliente + productos
    const contenido = document.createElement('div'); contenido.className = 'contenido-detalle-pedido';

    const seccionCliente = document.createElement('div'); seccionCliente.className = 'seccion-cliente';
    const cliente = pedido.cliente || {};
    seccionCliente.innerHTML = `
        <h4>Información del Cliente</h4>
        <p><strong>Nombre:</strong> ${cliente.nombre || '-'}</p>
        <p><strong>Identificación:</strong> ${cliente.identificacion || '-'}</p>
        <p><strong>Dirección:</strong> ${cliente.direccion || '-'}</p>
        <p><strong>Teléfono:</strong> ${cliente.telefono || '-'}</p>
        <p><strong>Correo:</strong> ${cliente.correo || '-'}</p>
        <p><strong>Fecha:</strong> ${pedido.fecha || '-'}</p>
    `;
    contenido.appendChild(seccionCliente);

    const seccionProductos = document.createElement('div'); seccionProductos.className = 'seccion-productos-pedido';
    seccionProductos.innerHTML = '<h4>Productos</h4>';

    const tabla = document.createElement('table'); tabla.className = 'tabla-productos-pedido';
    const thead = document.createElement('thead');
    const trHead = document.createElement('tr'); ['Producto','Cantidad','Precio','Subtotal'].forEach(t => { const th = document.createElement('th'); th.textContent = t; trHead.appendChild(th); });
    thead.appendChild(trHead); tabla.appendChild(thead);

    const tbody = document.createElement('tbody');
    (pedido.productos || []).forEach(p => {
        const tr = document.createElement('tr');
        const tdNombre = document.createElement('td'); tdNombre.textContent = p.nombre + (p.talla ? ` - Talla: ${p.talla}` : ''); tr.appendChild(tdNombre);
        const tdCant = document.createElement('td'); tdCant.textContent = p.cantidad; tr.appendChild(tdCant);
        const tdPrecio = document.createElement('td'); tdPrecio.className = 'precio'; tdPrecio.textContent = (typeof formatearPrecio === 'function' ? formatearPrecio(p.precio) : ('$' + (p.precio||0))); tr.appendChild(tdPrecio);
        const tdSubtotal = document.createElement('td'); tdSubtotal.className = 'subtotal'; tdSubtotal.textContent = (typeof formatearPrecio === 'function' ? formatearPrecio(p.precio * p.cantidad) : ('$' + ((p.precio||0) * (p.cantidad||0))));
        tr.appendChild(tdSubtotal);
        tbody.appendChild(tr);
    });
    tabla.appendChild(tbody);
    seccionProductos.appendChild(tabla);
    contenido.appendChild(seccionProductos);

    modal.appendChild(contenido);

    // Footer
    const footer = document.createElement('div'); footer.className = 'modal-footer';
    const totalDiv = document.createElement('div'); totalDiv.className = 'total-final'; totalDiv.innerHTML = `<strong>Total:</strong> ${typeof formatearPrecio === 'function' ? formatearPrecio(pedido.total) : ('$' + (pedido.total||0))}`;
    const btnCerrarFooter = document.createElement('button'); btnCerrarFooter.className = 'boton-cerrar-modal'; btnCerrarFooter.type = 'button'; btnCerrarFooter.textContent = 'Cerrar';
    footer.appendChild(totalDiv); footer.appendChild(btnCerrarFooter);
    modal.appendChild(footer);

    // Añadir al body
    document.body.appendChild(overlay); document.body.appendChild(modal);

    // Focus
    btnCerrar.focus();

    // Listeners
    function manejarCerrar() { cerrarDetallePedido(); }
    btnCerrar.addEventListener('click', manejarCerrar);
    btnCerrarFooter.addEventListener('click', manejarCerrar);
    overlay.addEventListener('click', manejarCerrar);
    document.addEventListener('keydown', detectarEscDetalle);
}

function cerrarDetallePedido() {
    const overlay = document.getElementById('overlayPedido');
    const modal = document.querySelector('.modal-detalle-pedido');
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    document.body.style.overflow = _previousBodyOverflow || '';
    pedidoSeleccionado = null;
    document.removeEventListener('keydown', detectarEscDetalle);
}

function detectarEscDetalle(e) { if (e.key === 'Escape') cerrarDetallePedido(); }

function buscarPedidoPorId(id) {
    return listaPedidos.find(p => p.id === id) || null;
}

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    renderizarPedidos();
});
