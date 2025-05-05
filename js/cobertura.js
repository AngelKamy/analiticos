import { datos, detalles } from './JSONdatos.js';

document.addEventListener('DOMContentLoaded', function () {
    const anoSelect = document.getElementById('anoSelect');
    const mesSelect = document.getElementById('mesSelect');
    const unidadSelect = document.getElementById('unidadSelect');
    const grupoEdadSelect = document.getElementById('grupoEdadSelect');
    const cardsGrid = document.getElementById('cardsGrid');
    const tarjetaDetalleInfo = document.getElementById('detalleInfo');
    const textoDetalle = document.getElementById('textoDetalle');

    const coloresPorGrupoEdad = {
        'Niño': '#239B56',
        'Adolescente': '#1F618D',
        'Mujer': '#C0392B',
        'Hombre': '#566573',
        'Adulto Mayor': '#F39C12',
        'Toda la Unidad': '#FF00B4'
    };

    // Funciones para inicializar selects
    function inicializarSelect(select, placeholder, opciones) {
        select.innerHTML = '';
        const placeholderOption = new Option(placeholder, '');
        placeholderOption.disabled = true;
        placeholderOption.selected = true;
        select.add(placeholderOption);
        opciones.forEach(opcion => select.add(new Option(opcion, opcion)));
    }

    function initAnoSelect() {
        const años = Object.keys(datos);
        inicializarSelect(anoSelect, 'Seleccione año', años);
        if (años.length > 0) {
            anoSelect.value = años[0];
            actualizarMesSelect();
        }
    }

    function actualizarMesSelect() {
        const año = anoSelect.value;
        const meses = Object.keys(datos[año] || {});
        inicializarSelect(mesSelect, 'Seleccione mes', meses);
        if (meses.length > 0) {
            mesSelect.value = meses[0];
            actualizarUnidadSelect();
        }
    }

    function actualizarUnidadSelect() {
        const año = anoSelect.value;
        const mes = mesSelect.value;
        if (año && mes) {
            const unidades = datos[año][mes].map(u => u.nombre);
            inicializarSelect(unidadSelect, 'Seleccione unidad', unidades);
            if (unidades.length > 0) {
                unidadSelect.value = unidades[0];
                actualizarGrupoEdadSelect();
            }
        }
    }

    function actualizarGrupoEdadSelect() {
        const año = anoSelect.value;
        const mes = mesSelect.value;
        const unidad = unidadSelect.value;
        if (año && mes && unidad) {
            const unidadDatos = datos[año][mes].find(u => u.nombre === unidad);
            const grupos = Object.keys(unidadDatos.gruposEdad);
            inicializarSelect(grupoEdadSelect, 'Seleccione grupo', ['todos', ...grupos]);
            grupoEdadSelect.value = 'todos';
            actualizarGraficos();
        }
    }

    // Función principal para actualizar gráficos
    function actualizarGraficos() {
        d3.selectAll('.card').remove();

        const año = anoSelect.value;
        const mes = mesSelect.value;
        const unidad = unidadSelect.value;
        const grupo = grupoEdadSelect.value;

        if (!año || !mes || !unidad || !grupo) return;

        const unidadDatos = datos[año][mes].find(u => u.nombre === unidad);
        const grupos = (grupo === 'todos') ? unidadDatos.gruposEdad : { [grupo]: unidadDatos.gruposEdad[grupo] };

        Object.entries(grupos).forEach(([grupoEdad, datosGrupo]) => {
            crearRadarChart(grupoEdad, datosGrupo, unidad);
        });
    }

    // Crear gráfico radar con D3.js (suavizado moderado y fill correcto)
    function crearRadarChart(grupoEdad, datosGrupo, unidadMedica) {
        const width = 300, height = 300; // Tamaño reducido para contener mejor los elementos
        const radius = Math.min(width, height) / 2 - 45; // Radio más pequeño para espacio de etiquetas
        const labelRadius = radius * 0.85; // Radio específico para posicionamiento de etiquetas

        const card = d3.select(cardsGrid)
            .append('div')
            .attr('class', 'card')
            .style('width', `${width + 20}px`)
            .style('height', `${height + 60}px`)
            .on('mouseenter', () => mostrarDetalles(grupoEdad, datosGrupo, unidadMedica))
            .on('mouseleave', () => tarjetaDetalleInfo.style.display = 'none');

        // Título de la tarjeta
        card.append("div")
            .attr("class", "card-title")
            .style("color", coloresPorGrupoEdad[grupoEdad])
            .html(`
                <h3>${grupoEdad}</h3>
                <small>${unidadMedica}</small>
            `);

        const svg = card.append('svg')
            .attr('width', width)
            .attr('height', height)
            .append('g')
            .attr('transform', `translate(${width / 2}, ${height / 2})`);

        const maxValor = d3.max(datosGrupo.valores) || 100;
        const escala = d3.scaleLinear()
            .domain([0, maxValor])
            .range([0, radius]);

        const anguloSlice = (2 * Math.PI) / datosGrupo.labels.length;

        const line = d3.lineRadial()
            .angle((_, i) => anguloSlice * i)
            .radius(d => escala(d))
            .curve(d3.curveLinearClosed);

        // Ejes mejorados
        svg.selectAll(".axis")
            .data(datosGrupo.labels)
            .enter()
            .append("line")
            .attr("x1", 0).attr("y1", 0)
            .attr("x2", (_, i) => Math.sin(anguloSlice * i) * radius * 0.95)
            .attr("y2", (_, i) => -Math.cos(anguloSlice * i) * radius * 0.95)
            .attr("stroke", "#bdc3c7")
            .attr("stroke-width", 1.5)
            .attr("stroke-dasharray", "2 3");

        // Polígono principal con animación
        const valoresCerrados = [...datosGrupo.valores, datosGrupo.valores[0]];

        const valoresDesdeCentro = new Array(valoresCerrados.length).fill(0);

        const path = svg.append("path")
            .datum(valoresDesdeCentro)
            .attr("d", line)
            .attr("fill", coloresPorGrupoEdad[grupoEdad])
            .attr("fill-opacity", 0)
            .attr("stroke", coloresPorGrupoEdad[grupoEdad])
            .attr("stroke-width", 3)
            .attr("opacity", 1);

        // Transición hacia los valores reales
        path.transition()
            .duration(800)
            .ease(d3.easeCubicOut)
            .attrTween("d", function () {
                const interpolador = d3.interpolate(valoresDesdeCentro, valoresCerrados);
                return t => line(interpolador(t));
            })
            .attr("fill-opacity", 0.2);


        // Puntos de datos
        svg.selectAll(".punto")
            .data(datosGrupo.valores)
            .enter()
            .append("circle")
            .attr("class", "punto")
            .attr("cx", (d, i) => Math.sin(anguloSlice * i) * escala(d))
            .attr("cy", (d, i) => -Math.cos(anguloSlice * i) * escala(d))
            .attr("r", 3)
            .attr("fill", "white")
            .attr("stroke", coloresPorGrupoEdad[grupoEdad])
            .attr("stroke-width", 1.5)
            .style("opacity", 0)
            .transition()
            .delay(600)
            .style("opacity", 1);
        // Dentro de la sección de puntos:
        const puntos = svg.selectAll(".punto")
            .data(datosGrupo.valores)
            .enter()
            .append("circle")
            .attr("class", "punto")
            // ... (resto de atributos)
            .on('mouseover', function (event, d) {
                d3.select(this).transition().duration(100)
                    .attr('r', 6)
                    .attr('stroke-width', 3);

                // Resaltar etiqueta correspondiente
                d3.selectAll(`.label: nth-child(${i + 1})`)
                    .transition()
                    .style('font-weight', '900')
                    .style('font-size', '11px');
            })
            .on('mouseout', function (event, d) {
                d3.select(this).transition().duration(100)
                    .attr('r', 4)
                    .attr('stroke-width', 2);

                d3.selectAll('.label')
                    .transition()
                    .style('font-weight', '600')
                    .style('font-size', '10px');
            });

        // === CÁLCULO Y ETIQUETA DEL PROMEDIO ===
        const calcularPromedio = (valores) => {
            const suma = valores.reduce((a, b) => a + b, 0);
            return (suma / valores.length).toFixed(1);
        };

        const promedio = calcularPromedio(datosGrupo.valores);

        card.append("div")
            .attr("class", "promedio")
            .style("position", "absolute")
            .style("bottom", "10px")
            .style("left", "50%")
            .style("transform", "translateX(-50%)")
            .style("background", "rgba(0,0,0,0.7)")
            .style("color", "white")
            .style("padding", "4px 8px")
            .style("border-radius", "4px")
            .style("font-size", "12px")
            .html(`Total: ${promedio}%`);
        // Etiquetas inteligentes
        // Dentro de crearRadarChart, modificar la sección de etiquetas:
        svg.selectAll(".label")
            .data(datosGrupo.labels)
            .enter()
            .append("text")
            .attr("class", "label")
            .attr("x", (_, i) => Math.sin(anguloSlice * i) * (radius * 0.75)) // Reducir distancia
            .attr("y", (_, i) => -Math.cos(anguloSlice * i) * (radius * 0.75))
            .html((d, i) => {
                const value = datosGrupo.valores[i].toFixed(1);
                return `<tspan class="bullet" fill="${coloresPorGrupoEdad[grupoEdad]}">●</tspan> 
            <tspan class="label-text" dx="5">${d}: ${value}%</tspan>`;
            })
            .style("font-size", "10px")
            .style("font-weight", "600")
            .style("text-anchor", "middle")
            .style("cursor", "pointer")
            .style("opacity", 0)
            .transition()
            .delay(800)
            .style("opacity", 1);
    }

    

    // Tooltip
    // Modificar la función mostrarDetalles:
    function mostrarDetalles(grupoEdad, datosGrupo, unidadMedica) {
        const detallesGrupo = detalles[grupoEdad] || [];
        const html = detallesGrupo.map((detalle, i) =>
            `<li>
            <span class="bullet" style="color:${coloresPorGrupoEdad[grupoEdad]}">●</span>
            <strong>${detalle}:</strong> 
            <span class="valor_detalle">${datosGrupo.valores[i]?.toFixed(1) || 'N/A'}%</span>
        </li>`
        ).join('');

        textoDetalle.innerHTML = `
        <div class="tooltip-header">
            <h4>${unidadMedica}</h4>
            <span class="grupo-edad" style="color:${coloresPorGrupoEdad[grupoEdad]}">${grupoEdad}</span>
        </div>
        <ul>${html}</ul>
    `;
        tarjetaDetalleInfo.style.display = 'block';
    }


    const tooltip = document.getElementById('detalleInfo');
    const grid = document.querySelector('.cards_grid');

    document.querySelectorAll('.card').forEach(card => {
        card.addEventListener('mouseenter', () => {
            const cardRect = card.getBoundingClientRect();
            const tooltipWidth = tooltip.offsetWidth;
            const tooltipHeight = tooltip.offsetHeight;
            const spacing = 12;

            let left = cardRect.right + spacing;
            let top = cardRect.top;

            let fitsRight = left + tooltipWidth < window.innerWidth;
            let fitsBelow = cardRect.bottom + tooltipHeight + spacing < window.innerHeight;

            if (window.innerWidth <= 768 || (!fitsRight && !fitsBelow)) {
                // En móvil o sin espacio: colocar tooltip fijo abajo del grid
                const gridRect = grid.getBoundingClientRect();
                tooltip.style.position = 'absolute';
                tooltip.style.left = `${gridRect.left}px`;
                tooltip.style.top = `${gridRect.bottom + spacing + window.scrollY}px`;
                tooltip.style.bottom = 'auto';
                tooltip.style.right = 'auto';
                tooltip.style.width = '300px';
            } else {
                // Hay espacio lateral o inferior: usar posición fija cercana a la tarjeta
                if (!fitsRight) {
                    left = cardRect.left - tooltipWidth - spacing;
                }

                if (!fitsBelow) {
                    top = cardRect.top - tooltipHeight - spacing;
                }

                tooltip.style.position = 'fixed';
                tooltip.style.left = `${left}px`;
                tooltip.style.top = `${top}px`;
                tooltip.style.bottom = 'auto';
                tooltip.style.right = 'auto';
            }

            tooltip.style.display = 'block';
        });

        card.addEventListener('mouseleave', () => {
            tooltip.style.display = 'none';
        });

        
    });

    

    document.querySelectorAll('.card').forEach(card => {
        card.addEventListener('mouseenter', () => {
            const cardRect = card.getBoundingClientRect();
            const tooltipWidth = tooltip.offsetWidth;
            const tooltipHeight = tooltip.offsetHeight;
            const spacing = 10;

            let left = cardRect.right + spacing;
            let top = cardRect.top;

            // Si no cabe a la derecha, muévelo a la izquierda
            if (left + tooltipWidth > window.innerWidth) {
                left = cardRect.left - tooltipWidth - spacing;
            }

            // Si no cabe a la izquierda, ubícalo debajo de la card
            if (left < 0) {
                left = spacing;
                top = cardRect.bottom + spacing;
            }

            // Evitar que se salga del borde inferior
            if (top + tooltipHeight > window.innerHeight) {
                top = window.innerHeight - tooltipHeight - spacing;
            }

            // Si estamos en móvil, usar posición fija abajo
            if (window.innerWidth <= 768) {
                tooltip.style.left = '5%';
                tooltip.style.top = 'auto';
                tooltip.style.right = 'auto';
                tooltip.style.bottom = '10px';
            } else {
                tooltip.style.left = `${left}px`;
                tooltip.style.top = `${top}px`;
                tooltip.style.right = 'auto';
                tooltip.style.bottom = 'auto';
            }

            tooltip.style.display = 'block';
        });

        card.addEventListener('mouseleave', () => {
            tooltip.style.display = 'none';
        });
    });
    // Event listeners
    anoSelect.addEventListener('change', actualizarGraficos);
    mesSelect.addEventListener('change', actualizarGraficos);
    unidadSelect.addEventListener('change', actualizarGraficos);
    grupoEdadSelect.addEventListener('change', actualizarGraficos);

    // Inicializar
    initAnoSelect();
});
