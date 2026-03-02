// --- GESTIÓN DE DATOS ---
// Iniciamos vacíos, esperando carga de JSON o creación manual
let empleados = JSON.parse(localStorage.getItem('icGlobalEmpleados')) || [];
let empleadosSeleccionados = []; 
let modoEdicion = false; // Flag para saber si estamos creando o editando

function saveData() {
    localStorage.setItem('icGlobalEmpleados', JSON.stringify(empleados));
    renderTable();
}

// 1. IMPORTAR / EXPORTAR JSON
function descargarJSON() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(empleados));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "empleados_icglobal.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
}

function cargarJSON(input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const json = JSON.parse(e.target.result);
            if (Array.isArray(json)) {
                empleados = json;
                saveData();
                alert('Base de datos actualizada correctamente.');
                renderTable();
            } else {
                alert('El formato del archivo JSON no es válido.');
            }
        } catch (err) {
            alert('Error al leer el archivo.');
        }
    };
    reader.readAsText(file);
}

// --- VISTAS Y NAVEGACIÓN ---
function showView(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active-view'));
    document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
    document.getElementById(`view-${viewId}`).classList.add('active-view');
    document.querySelector(`nav button[onclick="showView('${viewId}')"]`).classList.add('active');
    
    if (viewId === 'lista') renderTable();
    if (viewId === 'gestion') setGestionMode('crear'); // Reset a crear por defecto
}

// --- RENDERIZADO TABLA ---
function renderTable() {
    const tbody = document.getElementById('lista-body');
    tbody.innerHTML = '';
    empleados.forEach(emp => {
        // Manejo de compatibilidad con versiones anteriores si no existen los campos de turno
        const tDia = emp.turnosDiurnos || 0;
        const tNoche = emp.turnosNocturnos || 0;
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${emp.id}</td>
            <td>${emp.nombre}</td>
            <td>${emp.cargo}</td>
            <td>${emp.direccion} <strong>(${emp.puntajeDistancia})</strong></td>
            <td>D: ${tDia} / N: ${tNoche}</td>
            <td>$${parseFloat(emp.ganancias).toFixed(2)}</td>
        `;
        tbody.appendChild(tr);
    });
}

// --- LÓGICA DE GESTIÓN (CREAR / EDITAR / ELIMINAR) ---
function setGestionMode(mode) {
    // UI Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active-tab'));
    document.querySelector(`button[onclick="setGestionMode('${mode}')"]`).classList.add('active-tab');

    // Ocultar todo primero
    document.getElementById('panel-formulario').classList.remove('hidden');
    document.getElementById('panel-eliminar').classList.add('hidden');
    document.getElementById('search-bar-edit').classList.add('hidden');
    
    const form = document.getElementById('form-empleado');
    form.reset();

    if (mode === 'crear') {
        form.classList.remove('hidden-on-search');
        document.getElementById('form-title').innerText = "Registrar Nuevo Empleado";
        document.getElementById('input-cedula').disabled = false;
        modoEdicion = false;
    } 
    else if (mode === 'editar') {
        form.classList.add('hidden-on-search'); // Ocultar form hasta buscar
        document.getElementById('search-bar-edit').classList.remove('hidden');
        document.getElementById('form-title').innerText = "Editando Empleado";
        modoEdicion = true;
    } 
    else if (mode === 'eliminar') {
        document.getElementById('panel-formulario').classList.add('hidden');
        document.getElementById('panel-eliminar').classList.remove('hidden');
        document.getElementById('delete-preview').classList.add('hidden');
    }
}

// Buscar para Editar
function buscarParaEditar() {
    const cedula = document.getElementById('search-id-edit').value;
    const emp = empleados.find(e => e.id === cedula);
    
    if (emp) {
        document.getElementById('form-empleado').classList.remove('hidden-on-search');
        document.getElementById('input-cedula').value = emp.id;
        document.getElementById('input-cedula').disabled = true; // No se edita la llave primaria
        document.getElementById('input-nombre').value = emp.nombre;
        document.getElementById('input-cargo').value = emp.cargo;
        document.getElementById('input-direccion').value = emp.direccion;
        document.getElementById('input-distancia').value = emp.puntajeDistancia;
        document.getElementById('input-ganancias').value = emp.ganancias;
        // Guardamos contadores ocultos
        document.getElementById('input-turnos-dia').value = emp.turnosDiurnos || 0;
        document.getElementById('input-turnos-noche').value = emp.turnosNocturnos || 0;
    } else {
        alert('Empleado no encontrado');
    }
}

// Guardar (Crear o Editar)
document.getElementById('form-empleado').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const nuevo = {
        id: document.getElementById('input-cedula').value,
        nombre: document.getElementById('input-nombre').value,
        cargo: document.getElementById('input-cargo').value,
        direccion: document.getElementById('input-direccion').value,
        puntajeDistancia: parseInt(document.getElementById('input-distancia').value),
        ganancias: parseFloat(document.getElementById('input-ganancias').value) || 0,
        // Preservar o iniciar contadores
        turnosDiurnos: parseInt(document.getElementById('input-turnos-dia').value) || 0,
        turnosNocturnos: parseInt(document.getElementById('input-turnos-noche').value) || 0
    };

    if (modoEdicion) {
        const index = empleados.findIndex(e => e.id === nuevo.id);
        if (index !== -1) empleados[index] = nuevo;
    } else {
        if (empleados.find(e => e.id === nuevo.id)) {
            alert('Error: Ya existe esa cédula.');
            return;
        }
        empleados.push(nuevo);
    }

    saveData();
    alert(modoEdicion ? 'Editado correctamente' : 'Creado correctamente');
    if(modoEdicion) setGestionMode('editar'); // Limpiar vista
    else document.getElementById('form-empleado').reset();
});

// Lógica Eliminar
let idEliminarTemp = null;
function buscarParaEliminar() {
    const cedula = document.getElementById('search-id-delete').value;
    const emp = empleados.find(e => e.id === cedula);
    if (emp) {
        idEliminarTemp = emp.id;
        document.getElementById('delete-preview').classList.remove('hidden');
        document.getElementById('delete-info').innerText = `${emp.nombre} - ${emp.cargo}`;
    } else {
        alert('No encontrado');
    }
}

function confirmarEliminacion() {
    if (idEliminarTemp) {
        empleados = empleados.filter(e => e.id !== idEliminarTemp);
        saveData();
        alert('Empleado eliminado.');
        setGestionMode('eliminar'); // Reset UI
        document.getElementById('search-id-delete').value = '';
    }
}

// --- GENERACIÓN DE TURNOS Y LISTA EDITABLE ---

function generarTurno() {
    if(empleados.length === 0) { alert("No hay empleados cargados."); return; }

    const cantidad = parseInt(document.getElementById('turno-cantidad').value);
    
    // Algoritmo: Ordenar por ganancias ascendente
    let candidatos = [...empleados].sort((a, b) => a.ganancias - b.ganancias);

    empleadosSeleccionados = [];
    let contadorDistanciaLejana = 0; 

    for (let i = 0; i < candidatos.length; i++) {
        if (empleadosSeleccionados.length === cantidad) break;
        let emp = candidatos[i];

        if (emp.puntajeDistancia >= 9) { // Consideramos 9 y 10 como lejos
            if (contadorDistanciaLejana < 1) {
                empleadosSeleccionados.push(emp);
                contadorDistanciaLejana++;
            } else {
                // Saltar si es posible
                if ((candidatos.length - i) > (cantidad - empleadosSeleccionados.length)) {
                    continue; 
                } else {
                    empleadosSeleccionados.push(emp); // Obligado agregar
                }
            }
        } else {
            empleadosSeleccionados.push(emp);
        }
    }
    renderListaSeleccionados();
    document.getElementById('resultado-turno').classList.remove('hidden');
}

// Renderizar la lista editable
function renderListaSeleccionados() {
    const listaUI = document.getElementById('lista-seleccionados');
    listaUI.innerHTML = '';
    
    empleadosSeleccionados.forEach((emp, index) => {
        const li = document.createElement('li');
        li.innerHTML = `
            <div>
                <strong>${emp.nombre}</strong> <small>(${emp.id})</small><br>
                <span style="font-size:0.85em">Ubicación: ${emp.puntajeDistancia} | $${emp.ganancias}</span>
            </div>
            <button onclick="removerDeSeleccion(${index})" class="btn-remove" title="Sacar del turno">🗑️</button>
        `;
        listaUI.appendChild(li);
    });
}

// Funciones de Edición de Lista
function removerDeSeleccion(index) {
    empleadosSeleccionados.splice(index, 1);
    renderListaSeleccionados();
}

function agregarManual() {
    const cedula = document.getElementById('manual-cedula').value;
    const emp = empleados.find(e => e.id === cedula);
    
    if (!emp) { alert("Empleado no existe en la base de datos"); return; }
    if (empleadosSeleccionados.find(e => e.id === cedula)) { alert("Ya está en la lista"); return; }
    
    empleadosSeleccionados.push(emp);
    renderListaSeleccionados();
    document.getElementById('manual-cedula').value = '';
}

// --- IMPRESIÓN PDF CON TIPO DE TURNO ---
function imprimirPDF() {
    if(empleadosSeleccionados.length === 0) { alert("Lista vacía"); return; }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    const lugar = document.getElementById('turno-lugar').value;
    const fecha = document.getElementById('turno-fecha').value.replace('T', ' ');
    const tipoTurno = document.getElementById('turno-tipo').value; // Diurno o Nocturno

    // Header
    doc.setFillColor(227, 112, 29);
    doc.rect(0, 0, 210, 24, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text("IC Global - Asignación de Turno", 14, 16);

    // Info
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(11);
    doc.text(`Lugar: ${lugar}`, 14, 34);
    doc.text(`Fecha: ${fecha}`, 14, 40);
    doc.setFontSize(14);
    doc.text(`Tipo: ${tipoTurno}`, 150, 36);

    // Tabla
    const dataTabla = empleadosSeleccionados.map(e => [e.nombre, e.id, e.cargo, e.direccion]);
    doc.autoTable({
        head: [['Nombre', 'Cédula', 'Cargo', 'Dirección']],
        body: dataTabla,
        startY: 48,
        theme: 'grid',
        headStyles: { fillColor: [84, 84, 84] }
    });

    // Actualizar contadores (Simulado, no guarda a BD automáticamente para evitar errores de doble clic, pero podría habilitarse)
    // updateCounters(tipoTurno);

    doc.save(`Turno_${tipoTurno}_${fecha}.pdf`);
}

// Inicializar
showView('lista');