// static/js/dichvudiennuoc_baocaodoanhthu.js

$(document).ready(function() {
    // --- UTILITY FUNCTIONS ---
    // ✅ SỬA: Dùng locale 'de-DE' (Đức) vì có format giống Việt Nam: 1.234.567,89
    function formatCurrency(num) {
        if (!num) return '0 đ';
        const rounded = parseFloat(num).toFixed(2);
        return new Intl.NumberFormat('de-DE').format(rounded) + ' đ';
    }
    
    function formatNumber(num, decimals = 2) {
        if (!num) return '0';
        return new Intl.NumberFormat('de-DE', {
            minimumFractionDigits: decimals, 
            maximumFractionDigits: decimals 
        }).format(parseFloat(num));
    }

    function getCookie(name) {
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                if (cookie.substring(0, name.length + 1) === (name + '=')) {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }
        return cookieValue;
    }
    const csrftoken = getCookie('csrftoken');

    const esc = DichVuUI.escapeHtml;
    const companyName = name => name || 'Không rõ khách thuê'; // thông báo có hợp đồng đã bị xóa

    // --- API FUNCTIONS ---
    async function api_fetchRevenueData(filters = {}) {
        try {
            $('.bg-white').addClass('loading');
            const queryParams = new URLSearchParams(filters).toString();
            const response = await fetch(`/dichvudiennuoc/api/baocaodoanhthu/filter/?${queryParams}`);
            const result = await response.json();
            
            if (result.success) {
                updateSummaryCards(result.summary);
                updateTables(result.data);
                updateScope(filters);
            } else {
                DichVuUI.notify('Lỗi: ' + result.message, 'error');
            }
        } catch (error) {
            console.error('API Error:', error);
            DichVuUI.notify('Lỗi kết nối server.', 'error');
        } finally {
            $('.bg-white').removeClass('loading');
        }
    }

    async function api_exportExcel(filters = {}) {
        try {
            const queryParams = new URLSearchParams(filters).toString();
            const response = await fetch(`/dichvudiennuoc/api/baocaodoanhthu/export/?${queryParams}`);
            
            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `BaoCaoDoanhThu_${new Date().toISOString().split('T')[0]}.xlsx`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            } else {
                DichVuUI.notify('Lỗi xuất Excel', 'error');
            }
        } catch (error) {
            console.error('Export Error:', error);
            DichVuUI.notify('Lỗi xuất file', 'error');
        }
    }

    // --- UI UPDATE FUNCTIONS ---
    function updateSummaryCards(summary) {
        $('#total-revenue').text(formatCurrency(summary.total_revenue));
        $('#total-revenue_dien').text(formatCurrency(summary.total_revenue_dien));
        $('#total-revenue_nuoc').text(formatCurrency(summary.total_revenue_nuoc));
    }

    function updateTables(data) {
        updateNotificationTable(data.thong_bao);
        updateServiceDetailTable(data.chi_tiet_dich_vu);
        updateUtilitySummaryTable(data.tong_hop_dien_nuoc);
        updateAllTableFooters(data);
        renderOverview(data);
    }

    // ✅ CẬP NHẬT: Hàm updateNotificationTable
    function updateNotificationTable(data) {
        const tbody = $('#notification-table-body');
        if (!data || data.length === 0) {
            tbody.html('<tr><td colspan="6" class="py-4 px-6 text-center text-gray-500">Không có dữ liệu.</td></tr>');
            return;
        }

        const rowsHtml = data.map(item => {
            let paymentDate = '<span class="text-gray-400">-</span>';
            if (item.thoigiantao) {
                const date = new Date(item.thoigiantao);
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const year = date.getFullYear();
                paymentDate = `${month}/${year}`;
            }
            return `
                <tr>
                    <td class="col-code"><span class="clamp-2" title="${esc(item.sotbdv)}">${esc(item.sotbdv)}</span></td>
                    <td class="col-company">${esc(companyName(item.tencongty))}</td>
                    <td class="text-right">${formatNumber(item.tongtiensauthue, 0)} đ</td>
                    <td class="text-right">${formatNumber(item.giam_tru, 0)} đ</td>
                    <td class="text-right font-bold">${formatNumber(item.tongtienthanhtoan, 0)} đ</td>
                    <td class="text-center">${paymentDate}</td>
                </tr>
            `;
        }).join('');
        tbody.html(rowsHtml);
    }


    function updateServiceDetailTable(data) {
        const table = $('#service-detail-table-body').closest('table');
        const tbody = $('#service-detail-table-body');
        const thead_th_count = table.find('thead th').length;

        // Chỉ hiện cột của dịch vụ có phát sinh trong kết quả lọc, bớt phải cuộn ngang
        const usedIds = new Set((data || []).flatMap(company => Object.keys(company.dich_vu)));
        table.find('thead th[data-service-id]').each(function() {
            const id = $(this).data('service-id');
            const unused = usedIds.size > 0 && !usedIds.has(String(id));
            $(this).prop('hidden', unused);
            $(`#total-service-${id}`).prop('hidden', unused);
        });

        if (!data || data.length === 0) {
            tbody.html(`<tr><td colspan="${thead_th_count}" class="py-4 px-6 text-center text-gray-500">Không có dữ liệu.</td></tr>`);
            return;
        }
        
        const serviceIds = table.find('thead th[data-service-id]:not([hidden])').map(function() {
            return $(this).data('service-id');
        }).get();

        const rowsHtml = data.map(company => {
            let rowTotal = 0;
            const companyCells = serviceIds.map(serviceId => {
                const service = company.dich_vu[serviceId];
                if (service) {
                    rowTotal += parseFloat(service.tongtiensauthue) || 0;
                    return `
                        <td class="text-right">
                            ${formatCurrency(service.tongtiensauthue)}
                            <br><small>(${formatNumber(service.tongsosudung)} ${esc(service.donvitinh)})</small>
                        </td>
                    `;
                }
                return '<td class="text-right">-</td>';
            }).join('');

            return `
                <tr>
                    <td class="company-name-cell">${esc(companyName(company.tencongty))}</td>
                    ${companyCells}
                    <td class="text-right font-bold company-total">${formatCurrency(rowTotal)}</td>
                </tr>
            `;
        }).join('');
        tbody.html(rowsHtml);
    }

    function updateUtilitySummaryTable(data) {
        const tbody = $('#utility-summary-table-body');
        if (!data || data.length === 0) {
            tbody.html('<tr><td colspan="5" class="py-4 px-6 text-center text-gray-500">Không có dữ liệu.</td></tr>');
            return;
        }

        const rowsHtml = data.map(company => `
            <tr>
                <td class="company-name-cell">${esc(companyName(company.tencongty))}</td>
                <td class="text-right">${formatCurrency(company.tong_tien_dien)}</td>
                <td class="text-right">${formatNumber(company.so_dien)} kWh</td>
                <td class="text-right">${formatCurrency(company.tong_tien_nuoc)}</td>
                <td class="text-right">${formatNumber(company.so_nuoc)} m³</td>
            </tr>
        `).join('');
        tbody.html(rowsHtml);
    }
    
    function updateAllTableFooters(data) {
        // 1. Notification Table
        const notificationTotals = data.thong_bao.reduce((acc, item) => {
            acc.gomThue += parseFloat(item.tongtiensauthue) || 0;
            acc.giamTru += parseFloat(item.giam_tru) || 0;
            acc.thanhToan += parseFloat(item.tongtienthanhtoan) || 0;
            return acc;
        }, { gomThue: 0, giamTru: 0, thanhToan: 0 });
        $('#total-tiengomthue').text(formatCurrency(notificationTotals.gomThue));
        $('#total-giamtru').text(formatCurrency(notificationTotals.giamTru));
        $('#total-tongtientt').text(formatCurrency(notificationTotals.thanhToan));

        // 2. Utility Summary Table
        const utilityTotals = data.tong_hop_dien_nuoc.reduce((acc, company) => {
            acc.tienDien += parseFloat(company.tong_tien_dien) || 0;
            acc.soDien += parseFloat(company.so_dien) || 0;
            acc.tienNuoc += parseFloat(company.tong_tien_nuoc) || 0;
            acc.soNuoc += parseFloat(company.so_nuoc) || 0;
            return acc;
        }, { tienDien: 0, soDien: 0, tienNuoc: 0, soNuoc: 0 });
        $('#total-tongtiendien').text(formatCurrency(utilityTotals.tienDien));
        $('#total-sodiensudung').text(`${formatNumber(utilityTotals.soDien)} kWh`);
        $('#total-tongtiennuoc').text(formatCurrency(utilityTotals.tienNuoc));
        $('#total-sonuocsudung').text(`${formatNumber(utilityTotals.soNuoc)} m³`);
        
        // 3. Service Detail Table
        const serviceTotals = {};
        const usageTotals = {};
        const unitMap = {};
        const serviceIds = $('#service-detail-table-body').closest('table').find('thead th[data-service-id]').map(function() {
            return $(this).data('service-id');
        }).get();

        serviceIds.forEach(id => {
            serviceTotals[id] = 0;
            usageTotals[id] = 0;
        });

        data.chi_tiet_dich_vu.forEach(company => {
            for (const serviceId in company.dich_vu) {
                if (serviceTotals.hasOwnProperty(serviceId)) {
                    const service = company.dich_vu[serviceId];
                    serviceTotals[serviceId] += parseFloat(service.tongtiensauthue) || 0;
                    usageTotals[serviceId] += parseFloat(service.tongsosudung) || 0;
                    if (!unitMap[serviceId]) {
                        unitMap[serviceId] = service.donvitinh;
                    }
                }
            }
        });

        for (const serviceId in serviceTotals) {
            const totalAmount = formatCurrency(serviceTotals[serviceId]);
            const totalUsage = formatNumber(usageTotals[serviceId]);
            const unit = unitMap[serviceId] || '';
            const htmlContent = `${totalAmount}<br><small>(${totalUsage} ${esc(unit)})</small>`;
            $(`#total-service-${serviceId}`).html(htmlContent);
        }

        // Tỉnh tổng dòng foooters
        let grandTotal = 0;
        for (const serviceId in serviceTotals) {
            grandTotal += serviceTotals[serviceId];
            const totalAmount = formatCurrency(serviceTotals[serviceId]);
            const totalUsage = formatNumber(usageTotals[serviceId]);
            const unit = unitMap[serviceId] || '';
            const htmlContent = `${totalAmount}<br><small>(${totalUsage} ${esc(unit)})</small>`;
            $(`#total-service-${serviceId}`).html(htmlContent);
        }
        $('#grand-total-all').text(formatCurrency(grandTotal));
    }

    // --- TỔNG QUAN VÀ BIỂU ĐỒ (chỉ trình bày lại dữ liệu đã có, không gọi thêm API) ---
    const TOP_COMPANIES = 8;
    const sum = (list, key) => (list || []).reduce((total, item) => total + (parseFloat(item[key]) || 0), 0);

    function formatCompact(num) {
        const [divisor, unit] = num >= 1e9 ? [1e9, ' tỷ'] : num >= 1e6 ? [1e6, ' tr'] : num >= 1e3 ? [1e3, ' nghìn'] : [1, ' đ'];
        return new Intl.NumberFormat('de-DE', { maximumFractionDigits: num >= 1e9 ? 2 : 1 }).format(num / divisor) + unit;
    }

    function updateScope(filters) {
        // Server chỉ lọc theo ngày khi có đủ cả hai ngày
        const viDate = value => value.split('-').reverse().join('/');
        const parts = [filters.start_date && filters.end_date ? `${viDate(filters.start_date)} - ${viDate(filters.end_date)}` : 'toàn bộ thời gian'];
        ['#customer-filter', '#service-filter'].forEach(selector => {
            if ($(selector).val() !== 'all') parts.push($(`${selector} option:selected`).text().trim());
        });
        $('#report-scope').text(parts.join(' · '));
    }

    function renderOverview(data) {
        const power = sum(data.tong_hop_dien_nuoc, 'tong_tien_dien');
        const water = sum(data.tong_hop_dien_nuoc, 'tong_tien_nuoc');
        const total = sum(data.chi_tiet_dich_vu, 'tong_tien_dich_vu');
        const mix = { power, water, other: Math.max(total - power - water, 0) };

        $('#overview-gross').text(formatCurrency(sum(data.thong_bao, 'tongtiensauthue')));
        $('#overview-discount').text(formatCurrency(sum(data.thong_bao, 'giam_tru')));
        $('#overview-count').text(data.thong_bao.length);
        $('#total-revenue_khac').text(formatCurrency(mix.other));
        const formatUsage = num => formatNumber(num, num % 1 ? 2 : 0);
        $('#usage-power').text(`${formatUsage(sum(data.tong_hop_dien_nuoc, 'so_dien'))} kWh`);
        $('#usage-water').text(`${formatUsage(sum(data.tong_hop_dien_nuoc, 'so_nuoc'))} m³`);
        for (const key in mix) {
            const share = total ? mix[key] / total * 100 : 0;
            $(`#mix-${key}`).text(`${formatNumber(share, 1)}%`);
            $(`#mix-bar .mark-${key}`).css('flex-grow', share).prop('hidden', !share);
        }

        renderMonthChart(data.thong_bao);
        renderCompanyChart(data.chi_tiet_dich_vu, data.tong_hop_dien_nuoc);
    }

    // Mốc trục tung tròn số, tối đa 4 khoảng
    function axisTicks(max) {
        const base = 10 ** Math.floor(Math.log10(max / 4));
        const step = base * [1, 2, 2.5, 5, 10].find(factor => base * factor * 4 >= max);
        return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
    }

    function setMark($mark, title, rows) {
        return $mark.data('tip', { title, rows }).attr('aria-label', `${title}: ${rows.map(row => `${row[1]} ${row[2]}`).join(', ')}`);
    }

    const EMPTY_CHART = '<p class="chart-empty">Không có dữ liệu.</p>';

    function renderMonthChart(notices) {
        const months = new Map(); // khóa: năm * 12 + tháng
        notices.filter(item => item.thoigiantao).forEach(item => {
            const date = new Date(item.thoigiantao);
            const key = date.getFullYear() * 12 + date.getMonth();
            const month = months.get(key) || { total: 0, count: 0 };
            month.total += parseFloat(item.tongtienthanhtoan) || 0;
            month.count += 1;
            months.set(key, month);
        });
        const max = Math.max(0, ...[...months.values()].map(month => month.total));
        const $chart = $('#chart-month');
        if (!max) return $chart.html(EMPTY_CHART);

        const ticks = axisTicks(max);
        const top = ticks[ticks.length - 1];
        const $axis = $('<div class="month-axis" aria-hidden="true">').append(ticks.map(tick =>
            $('<span>').css('bottom', `${tick / top * 100}%`).text(tick ? formatCompact(tick) : '0')));
        const $plot = $('<div class="month-plot" role="group" aria-label="Doanh thu từng tháng, dùng phím mũi tên để xem">');
        const first = Math.min(...months.keys());
        const last = Math.max(...months.keys());
        for (let key = first; key <= last; key++) { // tháng không có thông báo vẫn giữ chỗ
            const { total, count } = months.get(key) || { total: 0, count: 0 };
            const year = Math.floor(key / 12);
            const month = key % 12 + 1;
            const $column = $('<div class="month-column" role="img">').attr('tabindex', key === last ? 0 : -1);
            const $bar = $('<span class="month-bar">').css('height', `${total / top * 100}%`);
            if (total === max) $bar.append($('<b>').text(formatCompact(total)));
            $column.append($('<div class="month-track">').append($bar), $('<span class="month-label">').text(month));
            if ((key === first && month < 12) || month === 1) $column.append($('<span class="month-year">').text(year));
            setMark($column, `Tháng ${month}/${year}`, [['', formatCurrency(total), `từ ${count} thông báo`]]);
            $plot.append($column);
        }
        $plot.append($('<div class="month-grid" aria-hidden="true">').append(ticks.map(tick => $('<i>').css('bottom', `${tick / top * 100}%`))));
        $chart.empty().append($axis, $plot);
        $chart.scrollLeft($chart[0].scrollWidth); // nhiều tháng thì mở ở tháng mới nhất
    }

    function renderCompanyChart(companies, utilities) {
        const utilityByName = new Map(utilities.map(item => [item.tencongty, item]));
        const rows = companies.map(company => {
            const utility = utilityByName.get(company.tencongty) || {};
            const total = parseFloat(company.tong_tien_dich_vu) || 0;
            const power = parseFloat(utility.tong_tien_dien) || 0;
            const water = parseFloat(utility.tong_tien_nuoc) || 0;
            return { name: companyName(company.tencongty), total, power, water, other: Math.max(total - power - water, 0) };
        }).filter(row => row.total > 0).sort((a, b) => b.total - a.total);
        const $chart = $('#chart-company');
        if (!rows.length) return $chart.html(EMPTY_CHART);

        $chart.empty().append(rows.slice(0, TOP_COMPANIES).map((row, index) => {
            const parts = [['power', 'Điện'], ['water', 'Nước'], ['other', 'Dịch vụ khác']].filter(([key]) => row[key] > 0);
            const $bar = $('<span class="company-bar">').css('width', `${row.total / rows[0].total * 100}%`)
                .append(parts.map(([key]) => $(`<i class="mark-${key}">`).css('flex-grow', row[key] / row.total)));
            const $row = $('<div class="company-row" role="img">').attr('tabindex', index ? -1 : 0).append(
                $('<span class="company-label clamp-2">').text(row.name),
                $('<span class="company-track">').append($bar),
                $('<span class="company-value">').text(formatCompact(row.total)));
            return setMark($row, row.name, [
                ...parts.map(([key, label]) => [key, formatCurrency(row[key]), label]),
                ['', formatCurrency(row.total), 'Tổng cộng']
            ]);
        }));
        const rest = rows.slice(TOP_COMPANIES);
        if (rest.length) {
            $chart.append($('<p class="kpi-note">').text(`Còn ${rest.length} khách thuê khác, tổng ${formatCompact(sum(rest, 'total'))}. Xem đủ ở bảng bên dưới.`));
        }
    }

    // Chú thích khi rê chuột, chạm hoặc chọn bằng bàn phím
    const $tip = $('#chart-tip');
    function showTip(mark) {
        const { title, rows } = $(mark).data('tip');
        $tip.empty().append($('<p>').text(title), rows.map(([key, value, label]) =>
            $('<div>').append(key ? $(`<i class="mark-${key}">`) : null, $('<b>').text(value), $('<span>').text(label)))).prop('hidden', false);
        const anchor = (mark.querySelector('.month-bar, .company-bar') || mark).getBoundingClientRect();
        const tip = $tip[0].getBoundingClientRect();
        const left = Math.min(Math.max(anchor.left + anchor.width / 2 - tip.width / 2, 8), window.innerWidth - tip.width - 8);
        const above = anchor.top - tip.height - 10;
        $tip.css({ left, top: above > 8 ? above : anchor.bottom + 10 });
    }
    $('.report-charts')
        .on('pointerenter focusin', '.month-column, .company-row', function() { showTip(this); })
        .on('pointerleave focusout', '.month-column, .company-row', () => $tip.prop('hidden', true));
    $('main').on('scroll', () => $tip.prop('hidden', true));

    // Phím mũi tên di chuyển trong biểu đồ và giữa các thẻ bảng, mỗi nhóm chỉ chiếm một điểm dừng Tab
    $('.report-charts, .report-tabs').on('keydown', '.month-column, .company-row, [role="tab"]', function(e) {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        const target = step && $(this).parent().children('[tabindex], [role="tab"]').get($(this).index() + step);
        if (!step) return;
        e.preventDefault();
        if (!target || $(this).index() + step < 0) return;
        $(this).attr('tabindex', -1);
        $(target).attr('tabindex', 0).trigger('focus');
        if (target.matches('[role="tab"]')) target.click();
    });

    $('.report-tabs [role="tab"]').on('click', function() {
        $('.report-tabs [role="tab"]').each((_, tab) => {
            const selected = tab === this;
            $(tab).attr({ 'aria-selected': selected, tabindex: selected ? 0 : -1 });
            $(`#${tab.getAttribute('aria-controls')}`).prop('hidden', !selected);
        });
    });

    function getCurrentFilters() {
        return {
            start_date: $('#start-date').val(),
            end_date: $('#end-date').val(),
            customer: $('#customer-filter').val(),
            service: $('#service-filter').val()
        };
    }

    // --- EVENT HANDLERS ---
    $('#filter-btn').on('click', function() {
        const filters = getCurrentFilters();
        api_fetchRevenueData(filters);
    });

    $('#export-report-btn').on('click', function() {
        const filters = getCurrentFilters();
        api_exportExcel(filters);
    });

    // --- INITIALIZATION ---
    try {
        const initialThongBaoData = document.getElementById('initial-thong-bao-data');
        const initialChiTietDVData = document.getElementById('initial-chi-tiet-dich-vu-data');
        const initialDienNuocData = document.getElementById('initial-dien-nuoc-data');

        if(initialThongBaoData && initialChiTietDVData && initialDienNuocData) {
            const initialData = {
                thong_bao: JSON.parse(initialThongBaoData.textContent),
                chi_tiet_dich_vu: JSON.parse(initialChiTietDVData.textContent),
                tong_hop_dien_nuoc: JSON.parse(initialDienNuocData.textContent)
            };
            updateTables(initialData);
        }
    } catch (e) {
        console.error("Could not parse initial data:", e);
    }
    console.log('Revenue Report initialized');
});