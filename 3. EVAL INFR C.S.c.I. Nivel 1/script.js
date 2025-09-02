document.addEventListener('DOMContentLoaded', () => {
    const STORAGE_KEY = 'evaluations_infra_v5_csi'; // Clave de almacenamiento para las evaluaciones
    const CIRCULATION_PERCENTAGE = 0.30; // Porcentaje para calcular la superficie de circulación
    
    // Referencias a elementos del DOM
    const table = document.getElementById('checklist-table');
    const totalRequeridoEl = document.getElementById('total-requerido');
    const totalCumplidoEl = document.getElementById('total-cumplido');
    const progressBar = document.getElementById('progress-bar');
    const percentageEl = document.getElementById('percentage');
    const superficieUtilInput = document.getElementById('superficie-util');
    const superficieCirculacionInput = document.getElementById('superficie-circulacion');
    const superficieTotalFinalInput = document.getElementById('superficie-total-final');
    
    // Referencias para elementos de impresión
    const printElements = {
        establecimiento: document.getElementById('print-establecimiento'),
        fecha: document.getElementById('print-fecha'),
        totalRequerido: document.getElementById('print-total-requerido'),
        totalCumplido: document.getElementById('print-total-cumplido'),
        percentage: document.getElementById('print-percentage'),
        superficieUtil: document.getElementById('print-superficie-util'),
        superficieCirculacion: document.getElementById('print-superficie-circulacion'),
        superficieTotalFinal: document.getElementById('print-superficie-total-final')
    };

    // Referencias a botones
    const saveBtn = document.getElementById('save-btn');
    const clearBtn = document.getElementById('clear-btn');
    const printBtn = document.getElementById('print-btn');
    const wordBtn = document.getElementById('word-btn');
    const excelBtn = document.getElementById('excel-btn');
    const shareBtn = document.getElementById('share-btn');
    const toggleSavedBtn = document.getElementById('toggle-saved-btn');
    const savedListEl = document.getElementById('saved-list');

    /**
     * Actualiza todos los cálculos de superficie y el porcentaje de cumplimiento.
     */
    const updateCalculations = () => {
        let totalRequerido = 0; // Suma de la columna "TOTAL (m²)" del HTML (superficie estándar requerida)
        let superficieCumplida = 0; // Suma de las superficies medidas por el usuario donde el ambiente "cuenta con"
        
        // Itera sobre cada fila de la tabla para calcular los totales
        table.querySelectorAll('tbody tr').forEach(row => {
            // El valor 'total' de la tabla HTML es la superficie requerida para ese ambiente.
            const totalM2Text = row.querySelector('.total')?.textContent;
            totalRequerido += parseFloat(totalM2Text) || 0; // Suma la superficie requerida de cada ambiente
            
            // Solo se suma la "superficie medida" si el ambiente "cuenta con" (el select tiene valor '1')
            // y si el input de superficie medida tiene un valor numérico válido.
            const checkAmbienteSelect = row.querySelector('.check-ambiente');
            if (checkAmbienteSelect && checkAmbienteSelect.value === '1') {
                const medidaInput = row.querySelector('.superficie-medida-input');
                if (medidaInput && !isNaN(parseFloat(medidaInput.value))) {
                    superficieCumplida += parseFloat(medidaInput.value);
                }
            }
        });
        
        const superficieUtil = superficieCumplida; // La superficie útil es la suma de las superficies cumplidas
        const superficieCirculacion = superficieUtil * CIRCULATION_PERCENTAGE; // 30% de la superficie útil
        const superficieTotalFinal = superficieUtil + superficieCirculacion; // Superficie total construida
        
        // Calcula el porcentaje de cumplimiento basado en la superficie cumplida sobre la requerida total.
        // Se limita a un máximo de 100% y se maneja la división por cero.
        const percentage = totalRequerido > 0 ? (superficieCumplida / totalRequerido) * 100 : 0;
        const clampedPercentage = Math.min(percentage, 100).toFixed(0); // Asegura que no exceda 100%

        // Actualiza los elementos del DOM con los valores calculados
        totalRequeridoEl.textContent = totalRequerido.toFixed(2);
        totalCumplidoEl.textContent = superficieCumplida.toFixed(2);
        percentageEl.textContent = `${clampedPercentage}%`;
        progressBar.style.width = `${clampedPercentage}%`;
        superficieUtilInput.value = superficieUtil.toFixed(2);
        superficieCirculacionInput.value = superficieCirculacion.toFixed(2);
        superficieTotalFinalInput.value = superficieTotalFinal.toFixed(2);
    };
    
    /**
     * Recopila todos los datos del formulario (cabecera, tabla, resumen, firmas).
     * @returns {object} Objeto con todos los datos de la evaluación.
     */
    const getFormData = () => {
        let currentArea = ''; // Para manejar las celdas con rowspan y asignar el área correcta
        const tableData = Array.from(table.querySelectorAll('tbody tr')).map(row => {
            const areaCell = row.querySelector('td[rowspan]');
            if (areaCell) {
                currentArea = areaCell.textContent.trim();
            }
            return {
                area: currentArea,
                ambiente: row.querySelector('[data-label="AMBIENTE"]').textContent.trim(),
                cantidad: row.querySelector('.cantidad').textContent,
                superficie: row.querySelector('.superficie').textContent, // Superficie unitaria requerida (del estándar)
                total: row.querySelector('.total').textContent, // Superficie total requerida para este ambiente (del estándar)
                cuentaAmbiente: row.querySelector('.check-ambiente').value, // 1=SÍ, 0=NO
                superficieMedida: row.querySelector('.superficie-medida-input').value, // Superficie medida por el usuario
                observaciones: row.querySelector('[data-label="OBSERVACIONES"] input').value.trim(),
            };
        });

        return {
            id: Date.now(), // ID único basado en la marca de tiempo para cada evaluación guardada
            header: {
                establecimiento: document.getElementById('establecimiento').value.trim(),
                coordinacion: document.getElementById('coordinacion').value.trim(),
                responsableHeader: document.getElementById('responsable-header').value.trim(),
                fecha: document.getElementById('fecha').value,
            },
            table: tableData,
            summary: {
                totalRequerido: totalRequeridoEl.textContent,
                totalCumplido: totalCumplidoEl.textContent,
                porcentajeCumplimiento: percentageEl.textContent,
                superficieUtil: superficieUtilInput.value,
                superficieCirculacion: superficieCirculacionInput.value,
                superficieTotalFinal: superficieTotalFinalInput.value,
            },
            signatures: {
                respNombre: document.getElementById('resp-nombre').value.trim(),
                evalNombre: document.getElementById('eval-nombre').value.trim(),
            }
        };
    };

    /**
     * Carga los datos de una evaluación guardada en el formulario.
     * @param {object} data - Objeto con los datos de la evaluación a cargar.
     */
    const loadFormData = (data) => {
        if (!data) return;
        document.getElementById('establecimiento').value = data.header.establecimiento;
        document.getElementById('coordinacion').value = data.header.coordinacion;
        document.getElementById('responsable-header').value = data.header.responsableHeader;
        document.getElementById('fecha').value = data.header.fecha;
        
        let currentArea = '';
        table.querySelectorAll('tbody tr').forEach((row) => {
            const areaCell = row.querySelector('td[rowspan]');
            if (areaCell) {
                currentArea = areaCell.textContent.trim();
            }
            // Encuentra la fila de datos guardados que coincide con el ambiente y el área actuales
            const rowData = data.table.find(item => item.ambiente === row.querySelector('[data-label="AMBIENTE"]').textContent.trim() && item.area === currentArea);
            if (rowData) {
                row.querySelector('.check-ambiente').value = rowData.cuentaAmbiente;
                row.querySelector('.superficie-medida-input').value = rowData.superficieMedida;
                row.querySelector('[data-label="OBSERVACIONES"] input').value = rowData.observaciones;
            }
        });
        document.getElementById('resp-nombre').value = data.signatures.respNombre;
        document.getElementById('eval-nombre').value = data.signatures.evalNombre;
        updateCalculations(); // Recalcula todo después de cargar los datos
        alert(`Evaluación de "${data.header.establecimiento}" cargada.`);
    };
    
    /**
     * Limpia todos los campos del formulario y restablece los valores por defecto.
     */
    const clearForm = () => {
        document.querySelector('.container').scrollTop = 0; // Desplaza al inicio del contenedor
        document.querySelectorAll('input[type="text"], input[type="number"]').forEach(input => input.value = '');
        
        // Establece la fecha actual por defecto en el formato YYYY-MM-DD
        const today = new Date();
        const year = today.getFullYear();
        const month = (today.getMonth() + 1).toString().padStart(2, '0');
        const day = today.getDate().toString().padStart(2, '0');
        document.getElementById('fecha').value = `${year}-${month}-${day}`; 
        
        table.querySelectorAll('.check-ambiente').forEach(sel => sel.value = '1'); // Marcar todos como "SÍ" por defecto
        table.querySelectorAll('.superficie-medida-input').forEach(input => input.value = ''); // Limpiar superficies medidas
        table.querySelectorAll('[data-label="OBSERVACIONES"] input').forEach(input => input.value = ''); // Limpiar observaciones
        updateCalculations(); // Recalcula con los campos limpios
    };

    // Funciones para interactuar con el almacenamiento local
    const getSavedEvaluations = () => JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const saveEvaluations = (evals) => localStorage.setItem(STORAGE_KEY, JSON.stringify(evals));
    
    /**
     * Renderiza la lista de evaluaciones guardadas en el panel lateral.
     */
    const renderSavedList = () => {
        const evaluations = getSavedEvaluations();
        savedListEl.innerHTML = evaluations.length === 0 
            ? '<p style="text-align: center; opacity: 0.7;">No hay evaluaciones guardadas.</p>'
            : evaluations.map(ev => {
                // Formatea la fecha para mostrarla de manera legible
                const date = ev.header.fecha ? new Date(ev.header.fecha + 'T00:00:00').toLocaleDateString('es-ES') : 'Sin Fecha';
                return `<div class="saved-item" data-id="${ev.id}">
                    <div class="info">
                        <strong>${ev.header.establecimiento || 'Sin Nombre'}</strong>
                        <small>${date} - ${ev.summary.porcentajeCumplimiento}</small>
                    </div>
                    <div class="buttons">
                        <button class="load-saved-btn" title="Cargar">Cargar</button>
                        <button class="delete-saved-btn" title="Eliminar">X</button>
                    </div>
                </div>`;
            }).join('');
    };

    /**
     * Exporta los datos de la evaluación a un archivo Word (.docx).
     * @param {object} data - Objeto con los datos de la evaluación.
     */
    const exportToWord = async (data) => {
        try {
            // Se asume que la librería docx está disponible globalmente como 'docx'
            const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableCell, TableRow, WidthType, BorderStyle } = docx;

            // Prepara las filas de la tabla para el documento Word
            const tableRows = [
                new TableRow({
                    children: [
                        new TableCell({ children: [new Paragraph({ text: "ÁREA", bold: true })] }),
                        new TableCell({ children: [new Paragraph({ text: "AMBIENTE", bold: true })] }),
                        new TableCell({ children: [new Paragraph({ text: "CANT. REQUERIDA", bold: true })] }),
                        new TableCell({ children: [new Paragraph({ text: "SUPERFICIE REQUERIDA (m²)", bold: true })] }),
                        new TableCell({ children: [new Paragraph({ text: "TOTAL REQUERIDO (m²)", bold: true })] }),
                        new TableCell({ children: [new Paragraph({ text: "CUENTA CON AMBIENTE", bold: true })] }),
                        new TableCell({ children: [new Paragraph({ text: "SUPERFICIE CUMPLIDA (m²)", bold: true })] }),
                        new TableCell({ children: [new Paragraph({ text: "OBSERVACIONES", bold: true })] }),
                    ],
                }),
                // Mapea los datos de la tabla de la evaluación a filas de la tabla de Word
                ...data.table.map(r => new TableRow({
                    children: [
                        new TableCell({ children: [new Paragraph(r.area)] }),
                        new TableCell({ children: [new Paragraph(r.ambiente)] }),
                        new TableCell({ children: [new Paragraph(r.cantidad)] }),
                        new TableCell({ children: [new Paragraph(r.superficie)] }),
                        new TableCell({ children: [new Paragraph(r.total)] }),
                        new TableCell({ children: [new Paragraph(r.cuentaAmbiente === '1' ? 'SÍ' : 'NO')] }),
                        new TableCell({ children: [new Paragraph(r.superficieMedida || '0.00')] }), // Muestra '0.00' si el campo está vacío
                        new TableCell({ children: [new Paragraph(r.observaciones)] }),
                    ],
                }))
            ];

            // Crea el documento Word
            const doc = new Document({
                sections: [{
                    children: [
                        new Paragraph({ text: "SERVICIO DEPARTAMENTAL DE SALUD TARIJA", alignment: AlignmentType.CENTER, heading: HeadingLevel.HEADING_2 }),
                        new Paragraph({ text: "GESTIÓN DE CALIDAD RED DE SALUD YACUIBA", alignment: AlignmentType.CENTER, heading: HeadingLevel.HEADING_3 }),
                        new Paragraph({ text: "FORMULACIÓN DE VERIFICACIÓN DE AMBIENTES E INFRAESTRUCTURA / CENTRO DE SALUD CON INTERNACIÓN (CSCI)", alignment: AlignmentType.CENTER, heading: HeadingLevel.HEADING_4 }),
                        
                        // Información de cabecera
                        new Paragraph({ text: `Establecimiento de Salud: ${data.header.establecimiento || 'N/A'}`, spacing: { before: 200, after: 100 } }),
                        new Paragraph({ text: `Coordinación de Red: ${data.header.coordinacion || 'N/A'}` }),
                        new Paragraph({ text: `Responsable del EESS: ${data.header.responsableHeader || 'N/A'}` }),
                        new Paragraph({ text: `Fecha de Evaluación: ${data.header.fecha || 'N/A'}`, spacing: { after: 400 } }),
                        
                        // Resumen de cumplimiento
                        new Paragraph({ text: "RESUMEN DE CUMPLIMIENTO", heading: HeadingLevel.HEADING_2, alignment: AlignmentType.CENTER, spacing: { before: 300, after: 200 } }),
                        new Paragraph({ text: `Superficie Requerida Total: ${data.summary.totalRequerido} m²` }),
                        new Paragraph({ text: `Superficie Cumplida Total: ${data.summary.totalCumplido} m²` }),
                        new Paragraph({ text: `Porcentaje de Cumplimiento: ${data.summary.porcentajeCumplimiento}` }),
                        new Paragraph({ text: `Superficie Útil (Suma de superficies cumplidas): ${data.summary.superficieUtil} m²` }),
                        new Paragraph({ text: `Superficie de Circulación (30% sobre la útil): ${data.summary.superficieCirculacion} m²` }),
                        new Paragraph({ text: `SUPERFICIE TOTAL CONSTRUIDA (Útil + Circulación): ${data.summary.superficieTotalFinal} m²`, bold: true, spacing: { after: 400 } }),

                        // Tabla detallada de ambientes
                        new Paragraph({ text: "DETALLE DE AMBIENTES EVALUADOS", heading: HeadingLevel.HEADING_2, alignment: AlignmentType.CENTER, spacing: { before: 300, after: 200 } }),
                        new Table({
                            rows: tableRows,
                            width: { size: 100, type: WidthType.PERCENTAGE },
                            borders: { // Bordes para la tabla en Word
                                top: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
                                bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
                                left: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
                                right: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
                                insideHorizontal: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
                                insideVertical: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
                            },
                        }),
                        new Paragraph({ text: "", spacing: { after: 800 } }), // Espacio para firmas
                        new Paragraph({ text: `Firma y sello Responsable EESS: ${data.signatures.respNombre || '_________________________'}`, alignment: AlignmentType.CENTER, spacing: { before: 800 } }),
                        new Paragraph({ text: `Firma y sello del Evaluador: ${data.signatures.evalNombre || '_________________________'}`, alignment: AlignmentType.CENTER, spacing: { before: 200 } }),
                    ],
                }],
            });

            // Genera el archivo Word y lo descarga
            const blob = await Packer.toBlob(doc);
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `Reporte_Infraestructura_${data.header.establecimiento || 'EESS'}.docx`;
            a.click();
            URL.revokeObjectURL(a.href);
        } catch(error) {
            console.error("Error al generar Word:", error);
            alert("Error al generar el archivo de Word. Asegúrese de que todos los campos estén llenos correctamente.");
        }
    };
    
    /**
     * Exporta los datos de la evaluación a un archivo Excel (.xlsx).
     * @param {object} data - Objeto con los datos de la evaluación.
     */
    const exportToExcel = (data) => {
        // Prepara los datos en formato de array de arrays para XLSX
        const ws_data = [
            // Títulos principales
            ['SERVICIO DEPARTAMENTAL DE SALUD TARIJA'],
            ['GESTIÓN DE CALIDAD RED DE SALUD YACUIBA'],
            ['FORMULACIÓN DE VERIFICACIÓN DE AMBIENTES E INFRAESTRUCTURA / CENTRO DE SALUD CON INTERNACIÓN (CSCI)'],
            [], // Fila vacía para espacio
            // Información del Proyecto
            ['Establecimiento de Salud:', data.header.establecimiento || 'N/A', '', 'Fecha de Evaluación:', data.header.fecha || 'N/A'],
            ['Coordinación de Red:', data.header.coordinacion || 'N/A', '', 'Responsable del EESS:', data.header.responsableHeader || 'N/A'],
            [],
            // Resumen de Cumplimiento
            ['RESUMEN DE CUMPLIMIENTO'],
            ['Superficie Requerida Total', 'Superficie Cumplida Total', 'Porcentaje de Cumplimiento', 'Superficie Útil', 'Superficie de Circulación (30% sobre la útil)', 'SUPERFICIE TOTAL CONSTRUIDA (Útil + Circulación)'],
            [
                (data.summary.totalRequerido || '0.00') + ' m²', 
                (data.summary.totalCumplido || '0.00') + ' m²', 
                (data.summary.porcentajeCumplimiento || '0%'), 
                (data.summary.superficieUtil || '0.00') + ' m²', 
                (data.summary.superficieCirculacion || '0.00') + ' m²', 
                (data.summary.superficieTotalFinal || '0.00') + ' m²'
            ],
            [],
            // Detalle de Ambientes
            ['DETALLE DE AMBIENTES EVALUADOS'],
            ['ÁREA', 'AMBIENTE', 'Cantidad Requerida', 'Superficie Requerida (m²)', 'Total Requerido (m²)', 'Cuenta con Ambiente', 'Superficie Cumplida (m²)', 'Observaciones']
        ];
        // Añade los datos de la tabla de la evaluación
        data.table.forEach(r => { 
            ws_data.push([ 
                r.area, 
                r.ambiente, 
                r.cantidad, 
                r.superficie, 
                r.total, 
                r.cuentaAmbiente === '1' ? 'SÍ' : 'NO', 
                r.superficieMedida || '0.00', // Muestra '0.00' si el campo está vacío
                r.observaciones 
            ]);
        });

        // Firmas para el Excel
        ws_data.push([]);
        ws_data.push(['Firma y sello Responsable EESS:', data.signatures.respNombre || '']);
        ws_data.push(['Firma y sello del Evaluador:', data.signatures.evalNombre || '']);

        const wb = XLSX.utils.book_new(); // Crea un nuevo libro de Excel
        const ws = XLSX.utils.aoa_to_sheet(ws_data); // Convierte los datos a una hoja de cálculo
        
        // Ajustar ancho de columnas para mejor legibilidad
        ws['!cols'] = [ 
            {wch:25}, {wch:45}, {wch:15}, {wch:20}, {wch:18}, {wch:20}, {wch:22}, {wch:50} 
        ];

        // Definir fusiones de celdas para los títulos y secciones
        ws['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } }, // SERVICIO DEPARTAMENTAL DE SALUD TARIJA
            { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } }, // GESTIÓN DE CALIDAD RED DE SALUD YACUIBA
            { s: { r: 2, c: 0 }, e: { r: 2, c: 7 } }, // FORMULACIÓN DE VERIFICACIÓN...
            { s: { r: 7, c: 0 }, e: { r: 7, c: 7 } }, // RESUMEN DE CUMPLIMIENTO
            { s: { r: 11, c: 0 }, e: { r: 11, c: 7 } } // DETALLE DE AMBIENTES EVALUADOS
        ];

        // Función auxiliar para aplicar estilos a las celdas
        const applyCellStyle = (cellRef, style) => {
            if (ws[cellRef]) {
                if (!ws[cellRef].s) ws[cellRef].s = {};
                Object.assign(ws[cellRef].s, style);
            }
        };

        // Estilos para títulos principales
        applyCellStyle('A1', { font: { sz: 14, bold: true }, alignment: { horizontal: "center" } });
        applyCellStyle('A2', { font: { sz: 12, bold: true }, alignment: { horizontal: "center" } });
        applyCellStyle('A3', { font: { sz: 11, bold: true }, alignment: { horizontal: "center" } });
        applyCellStyle('A8', { font: { bold: true, sz: 12 }, alignment: { horizontal: "center" } });
        applyCellStyle('A12', { font: { bold: true, sz: 12 }, alignment: { horizontal: "center" } });

        // Estilos para cabeceras de tablas y subtítulos (negrita)
        const headerBoldStyle = { font: { bold: true } };
        
        applyCellStyle('A5', headerBoldStyle); applyCellStyle('D5', headerBoldStyle);
        applyCellStyle('A6', headerBoldStyle); applyCellStyle('D6', headerBoldStyle);

        for (let c = 0; c < 6; c++) { // Cabeceras de resumen (Columnas A a F)
            applyCellStyle(XLSX.utils.encode_cell({ r: 8, c: c }), headerBoldStyle);
        }

        for (let c = 0; c < 8; c++) { // Cabeceras de la tabla de detalle (Columnas A a H)
            applyCellStyle(XLSX.utils.encode_cell({ r: 12, c: c }), headerBoldStyle);
        }

        XLSX.utils.book_append_sheet(wb, ws, "Reporte_Infraestructura"); // Añade la hoja al libro
        XLSX.writeFile(wb, `Reporte_Infraestructura_${data.header.establecimiento || 'EESS'}.xlsx`); // Descarga el archivo
    };

    /**
     * Prepara y abre la ventana de impresión del navegador.
     */
    const preparePrint = () => {
        const data = getFormData();
        // Rellena los elementos del resumen de impresión con los datos actuales
        printElements.establecimiento.textContent = data.header.establecimiento;
        printElements.fecha.textContent = data.header.fecha;
        printElements.totalRequerido.textContent = data.summary.totalRequerido;
        printElements.totalCumplido.textContent = data.summary.totalCumplido;
        printElements.percentage.textContent = data.summary.porcentajeCumplimiento;
        printElements.superficieUtil.textContent = data.summary.superficieUtil;
        printElements.superficieCirculacion.textContent = data.summary.superficieCirculacion;
        printElements.superficieTotalFinal.textContent = data.summary.superficieTotalFinal;
        window.print(); // Abre la ventana de impresión
    };

    // --- Event Listeners ---

    // Escucha cambios en los inputs y selects de la tabla para actualizar los cálculos
    table.addEventListener('input', updateCalculations);

    // Botón para guardar la evaluación
    saveBtn.addEventListener('click', () => {
        const data = getFormData();
        if (!data.header.establecimiento) {
            alert('El nombre del establecimiento es obligatorio para guardar.');
            return;
        }
        const evaluations = getSavedEvaluations();
        evaluations.unshift(data); // Añade la nueva evaluación al principio de la lista
        saveEvaluations(evaluations);
        alert('Evaluación guardada con éxito.');
        renderSavedList(); // Actualiza la lista de evaluaciones guardadas
    });

    // Botón para limpiar el formulario
    clearBtn.addEventListener('click', () => {
        if (confirm('¿Está seguro de limpiar todos los campos del formulario? Los datos no guardados se perderán.')) {
            clearForm();
        }
    });

    // Botones de exportación e impresión
    printBtn.addEventListener('click', preparePrint);
    wordBtn.addEventListener('click', () => exportToWord(getFormData()));
    excelBtn.addEventListener('click', () => exportToExcel(getFormData()));

    // Botón para compartir resumen (Web Share API o fallback)
    shareBtn.addEventListener('click', async () => {
        const data = getFormData();
        const summaryText = `*Resumen de Evaluación de Infraestructura*\n\n` +
                          `*Establecimiento:* ${data.header.establecimiento || 'No especificado'}\n` +
                          `*Fecha:* ${data.header.fecha}\n\n` +
                          `*Cumplimiento Total:* ${data.summary.porcentajeCumplimiento}\n` +
                          `*Superficie Cumplida:* ${data.summary.totalCumplido} m²\n` +
                          `*Superficie Total Construida:* ${data.summary.superficieTotalFinal} m²`;

        if (navigator.share) { // Verifica si el navegador soporta la Web Share API
            try {
                await navigator.share({ title: 'Resumen de Evaluación', text: summaryText });
            } catch (error) {
                console.error('Error al compartir:', error);
                alert('No se pudo compartir el resumen. Asegúrese de estar usando un dispositivo móvil y que la página esté en HTTPS.');
            }
        } else {
            // Fallback para navegadores que no soportan la Web Share API
            alert('La función de compartir no es compatible con tu navegador. Copia este texto para enviarlo:\n\n' + summaryText);
        }
    });

    // Botón para mostrar/ocultar la lista de evaluaciones guardadas
    toggleSavedBtn.addEventListener('click', () => {
        const isHidden = savedListEl.classList.toggle('hidden');
        toggleSavedBtn.textContent = isHidden ? 'Ver Evaluaciones Guardadas' : 'Ocultar Evaluaciones';
        if (!isHidden) renderSavedList(); // Renderiza la lista solo si se va a mostrar
    });

    // Maneja los clics en los botones de "Cargar" y "Eliminar" de las evaluaciones guardadas
    savedListEl.addEventListener('click', e => {
        const button = e.target.closest('button');
        const item = e.target.closest('.saved-item');
        if (!button || !item) return;

        const id = parseInt(item.dataset.id, 10);
        const evaluations = getSavedEvaluations();
        const data = evaluations.find(ev => ev.id === id);
        
        if (button.classList.contains('load-saved-btn')) {
            if (confirm(`¿Desea cargar la evaluación de "${data.header.establecimiento}"? Los datos actuales en el formulario se perderán.`)) {
                loadFormData(data);
            }
        } else if (button.classList.contains('delete-saved-btn')) {
            if (confirm(`¿Está seguro de eliminar permanentemente la evaluación de "${data.header.establecimiento}"?`)) {
                const updatedEvals = evaluations.filter(ev => ev.id !== id);
                saveEvaluations(updatedEvals);
                renderSavedList(); // Vuelve a renderizar la lista después de eliminar
            }
        }
    });

    // Inicializar el formulario y las cálculos al cargar la página
    clearForm(); // Limpia el formulario y establece la fecha por defecto
    renderSavedList(); // Carga y muestra la lista de evaluaciones guardadas al inicio
});